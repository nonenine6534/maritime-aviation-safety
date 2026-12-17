"use strict";
// Demo con datos de ejemplo: tres encuentros típicos en el puente.
const { assessEncounter } = require("./colregs");

const casos = [
  ["Proa a proa en un canal",
    { ownCourseDeg: 45, otherCourseDeg: 225, bearingToOtherDeg: 47,
      distanceNm: 2.4, ownSpeedKn: 12, otherSpeedKn: 12 }],
  ["Cruce con un buque por estribor",
    { ownCourseDeg: 0, otherCourseDeg: 270, bearingToOtherDeg: 55,
      distanceNm: 3.1, ownSpeedKn: 14, otherSpeedKn: 11 }],
  ["Nos alcanza un buque más rápido por la popa",
    { ownCourseDeg: 180, otherCourseDeg: 178, bearingToOtherDeg: 2,
      distanceNm: 1.2, ownSpeedKn: 9, otherSpeedKn: 17 }],
];

for (const [nombre, datos] of casos) {
  const r = assessEncounter(datos);
  console.log(`\n${nombre}`);
  console.log(`  Situación: ${r.situation} (regla ${r.rule})`);
  console.log(`  Demora relativa: ${r.relativeBearingDeg}° · Riesgo: ${r.risk}`);
  console.log(`  Nuestro papel: ${r.role}`);
  console.log(`  Acción: ${r.action}`);
}
