"use strict";

/** Pruebas automáticas con el runner integrado de Node: node --test */

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeWindshear, peakToTroughLoss } = require("./windshear");

const calm = [
  { tSec: 0, altitudeFt: 1500, headwindKt: 12, verticalWindFpm: -100 },
  { tSec: 10, altitudeFt: 1100, headwindKt: 11, verticalWindFpm: -80 },
  { tSec: 20, altitudeFt: 700, headwindKt: 10, verticalWindFpm: -50 },
];

const microburst = [
  { tSec: 0, altitudeFt: 1200, headwindKt: 10, verticalWindFpm: 0 },
  { tSec: 8, altitudeFt: 950, headwindKt: 24, verticalWindFpm: 300 },
  { tSec: 16, altitudeFt: 700, headwindKt: 6, verticalWindFpm: -1400 },
  { tSec: 24, altitudeFt: 450, headwindKt: -14, verticalWindFpm: -900 },
];

test("aproximación tranquila no dispara alerta", () => {
  const r = analyzeWindshear(calm);
  assert.equal(r.alert, "NORMAL");
  assert.equal(r.headwindLossKt, 2);
});

test("microburst se detecta como severo con pérdida pico a valle", () => {
  const r = analyzeWindshear(microburst);
  assert.equal(r.alert, "SEVERE");
  assert.equal(r.headwindLossKt, 38); // de +24 kt de frente a -14 kt de cola
  assert.equal(r.lossFromSec, 8);
  assert.equal(r.lossToSec, 24);
  assert.equal(r.worstDowndraftFpm, -1400);
  assert.match(r.recommendation, /escape/);
});

test("pérdida moderada en altura es WARNING; cerca del suelo sube a SEVERE", () => {
  const high = [
    { tSec: 0, altitudeFt: 3000, headwindKt: 20, verticalWindFpm: 0 },
    { tSec: 10, altitudeFt: 2600, headwindKt: 3, verticalWindFpm: -200 },
  ];
  const low = high.map((s) => ({ ...s, altitudeFt: s.altitudeFt - 2200 }));
  assert.equal(analyzeWindshear(high).alert, "WARNING");
  assert.equal(analyzeWindshear(low).alert, "SEVERE");
});

test("en despegue la recomendación es demorar, no frustrar", () => {
  const samples = [
    { tSec: 0, altitudeFt: 1500, headwindKt: 20, verticalWindFpm: 0 },
    { tSec: 10, altitudeFt: 1900, headwindKt: 3, verticalWindFpm: -200 },
  ];
  const r = analyzeWindshear(samples, { phase: "takeoff" });
  assert.equal(r.alert, "WARNING");
  assert.match(r.recommendation, /demorar el despegue/);
});

test("la corriente descendente sola también dispara alerta", () => {
  const samples = [
    { tSec: 0, altitudeFt: 2000, headwindKt: 10, verticalWindFpm: 0 },
    { tSec: 10, altitudeFt: 1600, headwindKt: 9, verticalWindFpm: -1200 },
  ];
  assert.equal(analyzeWindshear(samples).alert, "WARNING");
});

test("peakToTroughLoss ignora subidas posteriores al valle", () => {
  const samples = [
    { tSec: 0, altitudeFt: 1000, headwindKt: 5 },
    { tSec: 5, altitudeFt: 900, headwindKt: 20 },
    { tSec: 10, altitudeFt: 800, headwindKt: 0 },
    { tSec: 15, altitudeFt: 700, headwindKt: 18 },
  ];
  const loss = peakToTroughLoss(samples);
  assert.equal(loss.lossKt, 20);
  assert.equal(loss.to.tSec, 10);
});

test("datos inválidos se rechazan", () => {
  assert.throws(() => analyzeWindshear([{ tSec: 0, altitudeFt: 1, headwindKt: 1 }]), TypeError);
  assert.throws(
    () =>
      analyzeWindshear([
        { tSec: 10, altitudeFt: 1000, headwindKt: 5 },
        { tSec: 5, altitudeFt: 900, headwindKt: 5 },
      ]),
    RangeError,
  );
  assert.throws(
    () =>
      analyzeWindshear([
        { tSec: 0, altitudeFt: 1000, headwindKt: NaN },
        { tSec: 5, altitudeFt: 900, headwindKt: 5 },
      ]),
    TypeError,
  );
});
