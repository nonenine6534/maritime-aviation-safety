/**
 * Pruebas del verificador de distancia en pista contaminada.
 * Ejecutar: node --test test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  evaluarOperacion,
  componentesViento,
  factorViento,
  factorPendiente,
  factorMasa,
  type DatosOperacion,
} from "./pista.ts";

const base: DatosOperacion = {
  operacion: "aterrizaje",
  distanciaSecaM: 1500,
  distanciaDisponibleM: 2400,
  rwycc: 6,
  velocidadReferenciaKt: 135,
  vientoFrenteKt: 0,
  vientoCruzadoKt: 0,
  pendientePct: 0,
  relacionMasa: 1,
};

test("pista seca sin viento ni pendiente: requerida = distancia del manual", () => {
  const e = evaluarOperacion(base);
  assert.equal(e.distanciaRequeridaM, 1500);
  assert.equal(e.veredicto, "seguro");
  assert.equal(e.margenM, 900);
});

test("la contaminación alarga la distancia de forma creciente", () => {
  const seca = evaluarOperacion(base).distanciaRequeridaM;
  const mojada = evaluarOperacion({ ...base, rwycc: 5 }).distanciaRequeridaM;
  const agua = evaluarOperacion({ ...base, rwycc: 3 }).distanciaRequeridaM;
  const hielo = evaluarOperacion({ ...base, rwycc: 1 }).distanciaRequeridaM;
  assert.ok(seca < mojada && mojada < agua && agua < hielo);
});

test("RWYCC 0 prohíbe operar aunque sobre pista", () => {
  const e = evaluarOperacion({ ...base, rwycc: 0, distanciaDisponibleM: 4000 });
  assert.equal(e.prohibidoOperar, true);
  assert.equal(e.veredicto, "no_seguro");
});

test("si la requerida supera la disponible, no_seguro", () => {
  const e = evaluarOperacion({ ...base, rwycc: 3, vientoFrenteKt: -10 });
  assert.ok(e.distanciaRequeridaM > base.distanciaDisponibleM);
  assert.equal(e.veredicto, "no_seguro");
  assert.ok(e.margenM < 0);
});

test("margen pequeño da precaucion", () => {
  // 1500 m en seco sobre 1650 m disponibles: margen ~9 %.
  const e = evaluarOperacion({ ...base, distanciaDisponibleM: 1650 });
  assert.equal(e.veredicto, "precaucion");
});

test("viento de frente acorta y de cola alarga (cuadrático)", () => {
  assert.ok(factorViento(135, 10) < 1);
  assert.ok(factorViento(135, -10) > 1);
  // 10 kt de cola castiga más de lo que ayudan 10 kt de frente.
  assert.ok(factorViento(135, -10) - 1 > 1 - factorViento(135, 10));
});

test("pendiente: cuesta arriba ayuda al aterrizaje y perjudica el despegue", () => {
  assert.ok(factorPendiente("aterrizaje", 1) < 1);
  assert.ok(factorPendiente("despegue", 1) > 1);
  assert.ok(factorPendiente("aterrizaje", -1) > 1);
});

test("masa: en despegue pesa al cuadrado, en aterrizaje lineal", () => {
  assert.ok(Math.abs(factorMasa("despegue", 1.1) - 1.21) < 1e-9);
  assert.equal(factorMasa("aterrizaje", 1.1), 1.1);
});

test("viento cruzado sobre el límite del RWYCC da no_seguro aunque quepa", () => {
  const e = evaluarOperacion({ ...base, rwycc: 3, vientoCruzadoKt: 25, distanciaDisponibleM: 4000 });
  assert.ok(e.margenM > 0);
  assert.equal(e.veredicto, "no_seguro");
});

test("componentes de viento: de frente puro y cruzado puro", () => {
  const frente = componentesViento(90, 90, 20);
  assert.ok(Math.abs(frente.frenteKt - 20) < 1e-9);
  assert.ok(Math.abs(frente.cruzadoKt) < 1e-9);
  const cruzado = componentesViento(90, 180, 20);
  assert.ok(Math.abs(cruzado.frenteKt) < 1e-9);
  assert.ok(Math.abs(cruzado.cruzadoKt - 20) < 1e-9);
  const cola = componentesViento(90, 270, 20);
  assert.ok(Math.abs(cola.frenteKt + 20) < 1e-9);
});

test("datos inválidos lanzan RangeError", () => {
  assert.throws(() => evaluarOperacion({ ...base, distanciaSecaM: 0 }), RangeError);
  assert.throws(() => evaluarOperacion({ ...base, vientoCruzadoKt: -1 }), RangeError);
  assert.throws(() => factorViento(100, 100), RangeError);
});
