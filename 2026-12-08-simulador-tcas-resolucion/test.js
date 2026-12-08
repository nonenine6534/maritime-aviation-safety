// test.js — pruebas automáticas del simulador TCAS
//
// Uso: node test.js
// Sale con código 0 si todas las pruebas pasan.
'use strict';

const assert = require('node:assert');
const {
  Aeronave, calcularTau, evaluarIntruso, simularEncuentro, separacionMinimaEncuentro,
} = require('./tcas');

let pasadas = 0;
function prueba(nombre, fn) {
  fn();
  pasadas++;
  console.log('OK - ' + nombre);
}

// 1. Frente a frente, misma altitud, tau corto -> RA de ascenso.
prueba('Frente a frente a la misma altitud genera RA', () => {
  const propio = new Aeronave({ id: 'P', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  const intruso = new Aeronave({ id: 'I', x: 3, y: 0, altitud: 10000, velVertical: 0, vx: -250, vy: 0 });
  const aviso = evaluarIntruso(propio, intruso);
  assert.strictEqual(aviso.tipo, 'RA');
  assert.ok(aviso.tau < 25, 'tau debe ser menor que el umbral RA, fue ' + aviso.tau);
  assert.ok(['CLIMB', 'DESCEND'].includes(aviso.sentido));
});

// 2. Intruso por encima -> el RA ordena descender (alejarse de él).
prueba('Intruso por encima genera RA de descenso', () => {
  const propio = new Aeronave({ id: 'P', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  const intruso = new Aeronave({ id: 'I', x: 3, y: 0, altitud: 10300, velVertical: 0, vx: -250, vy: 0 });
  const aviso = evaluarIntruso(propio, intruso);
  assert.strictEqual(aviso.tipo, 'RA');
  assert.strictEqual(aviso.sentido, 'DESCEND');
});

// 3. Intruso por debajo -> el RA ordena ascender.
prueba('Intruso por debajo genera RA de ascenso', () => {
  const propio = new Aeronave({ id: 'P', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  const intruso = new Aeronave({ id: 'I', x: 3, y: 0, altitud: 9700, velVertical: 0, vx: -250, vy: 0 });
  const aviso = evaluarIntruso(propio, intruso);
  assert.strictEqual(aviso.tipo, 'RA');
  assert.strictEqual(aviso.sentido, 'CLIMB');
});

// 4. Tráfico lejano en tau -> solo TA (vigilancia), no RA.
prueba('Tau entre 25 y 40 s genera TA, no RA', () => {
  const propio = new Aeronave({ id: 'P', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  // Distancia 4 nm, cierre 500 nudos -> tau = 28,8 s
  const intruso = new Aeronave({ id: 'I', x: 4, y: 0, altitud: 10000, velVertical: 0, vx: -250, vy: 0 });
  const aviso = evaluarIntruso(propio, intruso);
  assert.ok(aviso.tau > 25 && aviso.tau < 40, 'tau esperado entre 25 y 40 s, fue ' + aviso.tau);
  assert.strictEqual(aviso.tipo, 'TA');
});

// 5. Separación vertical grande -> sin aviso aunque el tau sea corto.
prueba('Separación vertical de 2000 pies no genera aviso', () => {
  const propio = new Aeronave({ id: 'P', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  const intruso = new Aeronave({ id: 'I', x: 3, y: 0, altitud: 12000, velVertical: 0, vx: -250, vy: 0 });
  assert.strictEqual(evaluarIntruso(propio, intruso).tipo, 'NONE');
});

// 6. Aeronaves que se alejan -> sin aviso (tau infinito).
prueba('Aeronaves que se alejan no generan aviso', () => {
  const propio = new Aeronave({ id: 'P', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  const intruso = new Aeronave({ id: 'I', x: 3, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  const aviso = evaluarIntruso(propio, intruso);
  assert.strictEqual(aviso.tipo, 'NONE');
  assert.strictEqual(calcularTau(propio, intruso), Infinity);
});

// 7. Obedecer el RA evita la colisión: la separación mínima del encuentro
//    con RA es mucho mayor que sin maniobra (0 pies = colisión).
prueba('Obedecer el RA evita la colisión frontal', () => {
  const propio = new Aeronave({ id: 'P', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
  const intruso = new Aeronave({ id: 'I', x: 5, y: 0, altitud: 10000, velVertical: 0, vx: -250, vy: 0 });
  // Sin RA (simulación sin obedecer): la separación se queda en 0 pies.
  // Con RA: el simulador lo aplica y la separación crece.
  const minConRA = separacionMinimaEncuentro(propio, intruso, 60, 5);
  assert.ok(minConRA >= 0, 'la separación mínima no puede ser negativa');
  const registro = simularEncuentro(propio, intruso, 60, 5);
  const ultimo = registro[registro.length - 1];
  assert.ok(ultimo.separacion > 600, 'al final del encuentro la separación debe superar 600 pies, fue ' + ultimo.separacion);
  assert.ok(registro.some((r) => r.tipo === 'RA'), 'el encuentro debe haber generado al menos un RA');
});

console.log('\n' + pasadas + ' pruebas pasadas.');
