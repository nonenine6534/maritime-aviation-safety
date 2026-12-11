// Pruebas automáticas. Ejecutar: node test.js
// Sale con código 0 si todo pasa, 1 si algo falla.

"use strict";

const assert = require("assert");
const {
  distanciaMillas,
  riesgoPunto,
  nivelRiesgo,
  tramoPracticable,
  rutaSegura,
} = require("./rutas");

let pasadas = 0;
function prueba(nombre, fn) {
  fn();
  pasadas++;
  console.log(`ok - ${nombre}`);
}

const calma = { vientoKt: 5, olaM: 0.3, visibilidadKm: 25 };
const tormenta = { vientoKt: 55, olaM: 7, visibilidadKm: 1 };

prueba("la distancia entre un punto y sí mismo es cero", () => {
  assert.strictEqual(distanciaMillas({ lat: 23, lon: -82 }, { lat: 23, lon: -82 }), 0);
});

prueba("un grado de latitud son unas 60 millas náuticas", () => {
  const d = distanciaMillas({ lat: 23, lon: -82 }, { lat: 24, lon: -82 });
  assert.ok(Math.abs(d - 60) < 1, `distancia inesperada: ${d}`);
});

prueba("la calma tiene riesgo bajo y la tormenta riesgo extremo", () => {
  assert.ok(riesgoPunto(calma) < 25);
  assert.ok(riesgoPunto(tormenta) >= 75);
  assert.strictEqual(nivelRiesgo(riesgoPunto(tormenta)), "extremo");
});

prueba("un tramo hacia la tormenta es impracticable", () => {
  assert.strictEqual(tramoPracticable(calma, tormenta), false);
  assert.strictEqual(tramoPracticable(calma, calma), true);
});

prueba("la ruta segura rodea la tormenta aunque sea más larga", () => {
  const puntos = {
    A: { lat: 23, lon: -82, meteo: calma },
    // B está en la ruta directa pero dentro de la tormenta.
    B: { lat: 23, lon: -81, meteo: tormenta },
    // C es el desvío seguro.
    C: { lat: 22, lon: -81, meteo: calma },
    D: { lat: 23, lon: -80, meteo: calma },
  };
  const conexiones = {
    A: ["B", "C"],
    B: ["A", "D"],
    C: ["A", "D"],
    D: ["B", "C"],
  };
  const ruta = rutaSegura(puntos, conexiones, "A", "D");
  assert.deepStrictEqual(ruta.puntos, ["A", "C", "D"]);
  assert.ok(ruta.riesgoMaximo < 25);
});

prueba("si todo está bloqueado devuelve null (esperar en puerto)", () => {
  const puntos = {
    A: { lat: 23, lon: -82, meteo: calma },
    B: { lat: 23, lon: -81, meteo: tormenta },
  };
  const conexiones = { A: ["B"], B: ["A"] };
  assert.strictEqual(rutaSegura(puntos, conexiones, "A", "B"), null);
});

prueba("un punto desconocido lanza error claro", () => {
  assert.throws(
    () => rutaSegura({ A: { lat: 0, lon: 0, meteo: calma } }, {}, "A", "X"),
    /Punto desconocido: X/
  );
});

console.log(`\n${pasadas} pruebas superadas.`);
