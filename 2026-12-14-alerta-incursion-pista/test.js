'use strict';

/** Pruebas automáticas con el módulo assert de Node (sin dependencias). */

const assert = require('node:assert');
const { evaluate, isOnRunway, timeToEnter } = require('./incursion');

const runway = { id: '06', lengthM: 3000, widthM: 45 };
let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

check('isOnRunway reconoce dentro y fuera del rectángulo', () => {
  assert.strictEqual(isOnRunway(runway, 1500, 0), true);
  assert.strictEqual(isOnRunway(runway, 1500, 30), false); // lateral fuera
  assert.strictEqual(isOnRunway(runway, 3100, 0), false); // más allá del final
});

check('pista vacía: CLEAR sin alertas', () => {
  const r = evaluate(runway, []);
  assert.strictEqual(r.status, 'CLEAR');
  assert.deepStrictEqual(r.alerts, []);
});

check('despegue autorizado con espera fuera: CLEAR', () => {
  const r = evaluate(runway, [
    { id: 'A1', x: 400, y: 0, vx: 60, vy: 0, clearance: 'takeoff' },
    { id: 'A2', x: 200, y: -90, vx: 0, vy: 0, clearance: 'none' },
  ]);
  assert.strictEqual(r.status, 'CLEAR');
});

check('ocupación sin autorización: ALERT', () => {
  const r = evaluate(runway, [
    { id: 'VEH-2', x: 1500, y: 5, vx: 0, vy: 8, clearance: 'none' },
  ]);
  assert.strictEqual(r.status, 'ALERT');
  assert.strictEqual(r.alerts[0].code, 'UNAUTHORIZED_OCCUPANCY');
});

check('aterrizaje + vehículo en pista: ALERT con ocupación múltiple', () => {
  const r = evaluate(runway, [
    { id: 'A1', x: 900, y: 0, vx: 70, vy: 0, clearance: 'land' },
    { id: 'VEH-2', x: 1500, y: 5, vx: 0, vy: 8, clearance: 'none' },
  ]);
  assert.strictEqual(r.status, 'ALERT');
  assert.ok(r.alerts.some((a) => a.code === 'MULTIPLE_OCCUPANCY' && a.severity === 'critical'));
});

check('timeToEnter estima la entrada y null si no entra', () => {
  // Desde y=-120 a 10 m/s: llega al borde (y=-22,5) en 9,75 s -> 10 s muestreado.
  assert.strictEqual(timeToEnter(runway, { id: 'A', x: 1200, y: -120, vx: 0, vy: 10 }), 10);
  assert.strictEqual(timeToEnter(runway, { id: 'B', x: 1200, y: -120, vx: 0, vy: 0 }), null);
  assert.strictEqual(timeToEnter(runway, { id: 'C', x: 1200, y: -120, vx: 0, vy: -10 }), null);
});

check('entrada prevista sin autorización con pista activa: ALERT', () => {
  const r = evaluate(runway, [
    { id: 'A1', x: 100, y: 0, vx: 0, vy: 0, clearance: 'lineup' },
    { id: 'A2', x: 1200, y: -120, vx: 0, vy: 10, clearance: 'none' },
  ]);
  assert.strictEqual(r.status, 'ALERT');
  const a = r.alerts.find((x) => x.code === 'PREDICTED_ENTRY');
  assert.ok(a && a.timeToConflictS === 10 && a.ids.includes('A1'));
});

check('entrada prevista lejana y pista libre: solo CAUTION', () => {
  const r = evaluate(runway, [
    { id: 'A2', x: 1200, y: -300, vx: 0, vy: 10, clearance: 'none' },
  ]);
  assert.strictEqual(r.status, 'CAUTION');
  assert.strictEqual(r.alerts[0].severity, 'warning');
});

check('cruce autorizado mientras otro despega: aviso', () => {
  const r = evaluate(runway, [
    { id: 'A1', x: 400, y: 0, vx: 60, vy: 0, clearance: 'takeoff' },
    { id: 'VEH-1', x: 2000, y: -100, vx: 0, vy: 10, clearance: 'cross' },
  ]);
  assert.strictEqual(r.status, 'CAUTION');
  assert.strictEqual(r.alerts[0].code, 'CROSSING_WHILE_ACTIVE');
});

check('datos inválidos lanzan TypeError', () => {
  assert.throws(() => evaluate({ id: '06', lengthM: 0, widthM: 45 }, []), TypeError);
  assert.throws(() => evaluate(runway, [
    { id: 'X', x: 0, y: 0, vx: 0, vy: 0, clearance: 'volar' },
  ]), TypeError);
});

console.log(`\n${passed} pruebas pasaron.`);
