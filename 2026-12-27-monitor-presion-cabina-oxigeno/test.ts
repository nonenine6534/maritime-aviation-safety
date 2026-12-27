/** Pruebas automáticas con el runner integrado de Node (node:test). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  altitudDesdePresionKpa,
  evaluarCabina,
  minutosOxigeno,
  presionEstandarKpa,
  tiempoUtilConcienciaSeg,
} from "./cabina.ts";

const base = {
  altitudAvionFt: 35000,
  altitudCabinaFt: 6000,
  regimenCabinaFtMin: 300,
  ocupantes: 150,
  oxigenoDisponibleLitros: 4500,
  flujoPorPersonaLMin: 2,
};

test("presión estándar: nivel del mar y crucero", () => {
  assert.ok(Math.abs(presionEstandarKpa(0) - 101.325) < 0.01);
  // A 35 000 ft la presión exterior ronda 23.8 kPa.
  assert.ok(Math.abs(presionEstandarKpa(35000) - 23.8) < 0.5);
});

test("altitud desde presión es la inversa de la presión estándar", () => {
  for (const ft of [0, 6000, 10000, 25000, 40000]) {
    const vuelta = altitudDesdePresionKpa(presionEstandarKpa(ft));
    assert.ok(Math.abs(vuelta - ft) < 1, `${ft} ft -> ${vuelta}`);
  }
});

test("crucero normal: sin alerta ni máscaras", () => {
  const r = evaluarCabina(base);
  assert.equal(r.nivel, "normal");
  assert.equal(r.requiereMascaras, false);
  assert.equal(r.descensoEmergencia, false);
  assert.ok(r.diferencialKpa > 40); // cabina a 6 000 ft vs exterior a 35 000 ft
});

test("cabina a 11 000 ft: alerta, aún sin máscaras", () => {
  const r = evaluarCabina({ ...base, altitudCabinaFt: 11000 });
  assert.equal(r.nivel, "alerta");
  assert.equal(r.requiereMascaras, false);
});

test("cabina a 15 000 ft: crítico con máscaras y descenso", () => {
  const r = evaluarCabina({ ...base, altitudCabinaFt: 15000 });
  assert.equal(r.nivel, "critico");
  assert.equal(r.requiereMascaras, true);
  assert.equal(r.descensoEmergencia, true);
});

test("descompresión rápida se detecta aunque la cabina aún no llegue a 14 000 ft", () => {
  const r = evaluarCabina({
    ...base,
    altitudCabinaFt: 9000,
    regimenCabinaFtMin: 6000,
  });
  assert.equal(r.nivel, "critico");
  assert.equal(r.requiereMascaras, true);
  assert.ok(r.mensajes.some((m) => m.includes("Descompresión")));
});

test("tiempo útil de conciencia cae con la altitud", () => {
  assert.ok(tiempoUtilConcienciaSeg(8000) > tiempoUtilConcienciaSeg(18000));
  assert.ok(tiempoUtilConcienciaSeg(18000) > tiempoUtilConcienciaSeg(25000));
  assert.ok(tiempoUtilConcienciaSeg(35000) <= 60);
  assert.ok(tiempoUtilConcienciaSeg(43000) <= 12);
});

test("minutos de oxígeno según ocupantes y flujo", () => {
  assert.equal(minutosOxigeno(4500, 150, 2), 15);
  assert.equal(minutosOxigeno(4500, 75, 2), 30);
  assert.throws(() => minutosOxigeno(100, 0, 2), RangeError);
});

test("oxígeno escaso se avisa en emergencia", () => {
  const r = evaluarCabina({
    ...base,
    altitudCabinaFt: 20000,
    oxigenoDisponibleLitros: 900, // 900 / (150*2) = 3 min
  });
  assert.equal(r.minutosOxigeno, 3);
  assert.ok(r.mensajes.some((m) => m.includes("Oxígeno escaso")));
});

test("entradas fuera de rango lanzan RangeError", () => {
  assert.throws(() => presionEstandarKpa(99999), RangeError);
  assert.throws(() => altitudDesdePresionKpa(0), RangeError);
});
