"use strict";

/** Pruebas automáticas: node test_riesgo_fatiga.js */

const assert = require("node:assert/strict");
const {
  evaluarFatiga,
  verificarDescansoSTCW,
  nivelDesdePuntuacion,
} = require("./riesgo_fatiga");

let pasadas = 0;
function prueba(nombre, fn) {
  fn();
  pasadas += 1;
  console.log(`ok - ${nombre}`);
}

const descansado = {
  horasSueno24h: 8, horasDespierto: 3, horasServicio24h: 8,
  guardiasNocturnas: 0, horaInicioGuardia: 8,
};

prueba("tripulante descansado: riesgo 0 y nivel BAJO", () => {
  const r = evaluarFatiga(descansado);
  assert.equal(r.puntuacion, 0);
  assert.equal(r.nivel, "BAJO");
});

prueba("dormir más de 8 h no da puntos negativos", () => {
  const r = evaluarFatiga({ ...descansado, horasSueno24h: 10 });
  assert.equal(r.factores.deficitSueno, 0);
});

prueba("déficit de sueño: 5 h aportan 24 puntos", () => {
  const r = evaluarFatiga({ ...descansado, horasSueno24h: 5 });
  assert.equal(r.factores.deficitSueno, 24);
  assert.equal(r.nivel, "BAJO"); // 24 < 25
});

prueba("valle circadiano de madrugada suma 10", () => {
  const r = evaluarFatiga({ ...descansado, horaInicioGuardia: 4 });
  assert.equal(r.factores.valleCircadiano, 10);
});

prueba("valle de primera hora de la tarde suma 5", () => {
  const r = evaluarFatiga({ ...descansado, horaInicioGuardia: 15 });
  assert.equal(r.factores.valleCircadiano, 5);
});

prueba("caso agotado llega a CRITICO sin pasar de 100", () => {
  const r = evaluarFatiga({
    horasSueno24h: 3, horasDespierto: 24, horasServicio24h: 16,
    guardiasNocturnas: 5, horaInicioGuardia: 4,
  });
  assert.equal(r.nivel, "CRITICO");
  assert.ok(r.puntuacion >= 75 && r.puntuacion <= 100);
});

prueba("más fatiga nunca reduce la puntuación", () => {
  const base = evaluarFatiga(descansado).puntuacion;
  const peor = evaluarFatiga({
    ...descansado, horasSueno24h: 6, horasDespierto: 18,
    guardiasNocturnas: 2, horaInicioGuardia: 3,
  }).puntuacion;
  assert.ok(peor > base);
});

prueba("umbrales de nivel", () => {
  assert.equal(nivelDesdePuntuacion(24), "BAJO");
  assert.equal(nivelDesdePuntuacion(25), "MODERADO");
  assert.equal(nivelDesdePuntuacion(50), "ALTO");
  assert.equal(nivelDesdePuntuacion(75), "CRITICO");
});

prueba("STCW: descanso suficiente cumple", () => {
  const r = verificarDescansoSTCW({ descanso24h: 10, descanso7d: 77 });
  assert.equal(r.cumple, true);
  assert.deepEqual(r.infracciones, []);
});

prueba("STCW: detecta ambas infracciones", () => {
  const r = verificarDescansoSTCW({ descanso24h: 6, descanso7d: 60 });
  assert.equal(r.cumple, false);
  assert.equal(r.infracciones.length, 2);
});

prueba("valores fuera de rango lanzan RangeError", () => {
  assert.throws(
    () => evaluarFatiga({ ...descansado, horasSueno24h: 30 }),
    RangeError
  );
  assert.throws(
    () => evaluarFatiga({ ...descansado, horaInicioGuardia: 24 }),
    RangeError
  );
});

prueba("valores no numéricos lanzan TypeError", () => {
  assert.throws(
    () => evaluarFatiga({ ...descansado, horasDespierto: "muchas" }),
    TypeError
  );
});

console.log(`\n${pasadas} pruebas superadas.`);
