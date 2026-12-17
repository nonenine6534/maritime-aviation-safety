"use strict";
const assert = require("node:assert");
const { assessEncounter } = require("./colregs");

let passed = 0;
function check(name, input, expected) {
  const r = assessEncounter(input);
  for (const [k, v] of Object.entries(expected)) {
    assert.strictEqual(r[k], v, `${name}: ${k} = ${r[k]}, esperado ${v}`);
  }
  passed++;
  console.log(`ok - ${name}`);
}

// Proa a proa: rumbos opuestos y el otro por la proa -> regla 14.
check("vuelta encontrada",
  { ownCourseDeg: 0, otherCourseDeg: 180, bearingToOtherDeg: 5,
    distanceNm: 2, ownSpeedKn: 12, otherSpeedKn: 11 },
  { rule: "14", role: "ambos deben maniobrar", risk: "medio" });

// Alcance: mismo rumbo, otro por la proa y más lento -> regla 13, cedemos.
check("alcanzamos nosotros",
  { ownCourseDeg: 90, otherCourseDeg: 95, bearingToOtherDeg: 92,
    distanceNm: 0.8, ownSpeedKn: 15, otherSpeedKn: 9 },
  { rule: "13", role: "buque que cede el paso", risk: "alto" });

// Nos alcanzan: otro por la popa y más rápido -> seguimos a rumbo.
check("nos alcanzan",
  { ownCourseDeg: 90, otherCourseDeg: 88, bearingToOtherDeg: 270,
    distanceNm: 1.5, ownSpeedKn: 9, otherSpeedKn: 16 },
  { rule: "13", role: "buque que sigue a rumbo" });

// Cruce por estribor -> regla 15, cedemos el paso.
check("cruce por estribor",
  { ownCourseDeg: 0, otherCourseDeg: 270, bearingToOtherDeg: 60,
    distanceNm: 4, ownSpeedKn: 12, otherSpeedKn: 12 },
  { rule: "15", role: "buque que cede el paso", risk: "bajo" });

// Cruce por babor -> seguimos a rumbo (reglas 15/17).
check("cruce por babor",
  { ownCourseDeg: 0, otherCourseDeg: 90, bearingToOtherDeg: 300,
    distanceNm: 4, ownSpeedKn: 12, otherSpeedKn: 12 },
  { rule: "15/17", role: "buque que sigue a rumbo" });

// Visibilidad reducida -> regla 19, sin buque que sigue a rumbo.
check("visibilidad reducida",
  { ownCourseDeg: 0, otherCourseDeg: 270, bearingToOtherDeg: 60,
    distanceNm: 2, ownSpeedKn: 8, otherSpeedKn: 10,
    restrictedVisibility: true },
  { rule: "19" });

// Entradas inválidas deben fallar, no clasificar a ciegas.
assert.throws(() => assessEncounter(
  { ownCourseDeg: 0, otherCourseDeg: 90, bearingToOtherDeg: 45,
    distanceNm: -1, ownSpeedKn: 10, otherSpeedKn: 10 }), RangeError);
passed++;
console.log("ok - distancia negativa rechazada");

console.log(`\n${passed} pruebas superadas`);
