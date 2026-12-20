// Pruebas automáticas del planificador de combustible de emergencia.
// Ejecutar:  node test_planificador_combustible.js
"use strict";

const assert = require("node:assert");
const {
  combustibleRequerido,
  evaluarEnVuelo,
} = require("./planificador_combustible");

let pasadas = 0;
function prueba(nombre, fn) {
  fn();
  pasadas++;
  console.log(`  ok - ${nombre}`);
}

const planBase = {
  combustibleViajeKg: 5200,
  combustibleAlternativoKg: 1400,
  consumoEsperaKgH: 2400,
  rodajeKg: 200,
};

prueba("requerido: contingencia 5 % y reserva final 30 min", () => {
  const r = combustibleRequerido(planBase);
  assert.strictEqual(r.contingenciaKg, 260);
  assert.strictEqual(r.reservaFinalKg, 1200);
  assert.strictEqual(r.totalKg, 200 + 5200 + 260 + 1400 + 1200);
});

prueba("bingo = alternativo + reserva final", () => {
  const r = combustibleRequerido(planBase);
  assert.strictEqual(r.bingoKg, 1400 + 1200);
});

prueba("reserva y contingencia configurables", () => {
  const r = combustibleRequerido({
    ...planBase,
    contingenciaPct: 10,
    reservaFinalMin: 45,
  });
  assert.strictEqual(r.contingenciaKg, 520);
  assert.strictEqual(r.reservaFinalKg, 1800);
});

prueba("vuelo normal -> OK", () => {
  const r = evaluarEnVuelo({
    ...planBase,
    combustibleActualKg: 6800,
    combustibleParaDestinoKg: 2600,
  });
  assert.strictEqual(r.estado, "OK");
  assert.strictEqual(r.restanteEnDestinoKg, 4200);
});

prueba("cerca del bingo -> PRECAUCION", () => {
  // Restante 2800 kg: por encima del bingo (2600) pero dentro del 15 %.
  const r = evaluarEnVuelo({
    ...planBase,
    combustibleActualKg: 5400,
    combustibleParaDestinoKg: 2600,
  });
  assert.strictEqual(r.estado, "PRECAUCION");
});

prueba("en bingo -> DESVIARSE", () => {
  // Restante 2100 kg: llega a destino pero ya no al alternativo con reserva.
  const r = evaluarEnVuelo({
    ...planBase,
    combustibleActualKg: 4700,
    combustibleParaDestinoKg: 2600,
  });
  assert.strictEqual(r.estado, "DESVIARSE");
});

prueba("bajo la reserva final -> EMERGENCIA", () => {
  // Restante 1000 kg < reserva final 1200 kg.
  const r = evaluarEnVuelo({
    ...planBase,
    combustibleActualKg: 3600,
    combustibleParaDestinoKg: 2600,
  });
  assert.strictEqual(r.estado, "EMERGENCIA");
});

prueba("espera extra se calcula en minutos", () => {
  const r = evaluarEnVuelo({
    ...planBase,
    combustibleActualKg: 5000,
    combustibleParaDestinoKg: 2600,
  });
  // Restan 2400 kg a 2400 kg/h = 60 min de espera.
  assert.strictEqual(r.esperaExtraMin, 60);
});

prueba("datos negativos se rechazan", () => {
  assert.throws(
    () => combustibleRequerido({ ...planBase, combustibleViajeKg: -1 }),
    /combustibleViajeKg/
  );
  assert.throws(
    () =>
      evaluarEnVuelo({
        ...planBase,
        combustibleActualKg: -5,
        combustibleParaDestinoKg: 100,
      }),
    /combustibleActualKg/
  );
});

console.log(`\n${pasadas} pruebas pasadas.`);
