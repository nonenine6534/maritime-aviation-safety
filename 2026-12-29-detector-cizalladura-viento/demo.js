"use strict";

/** Demo con datos de ejemplo: una aproximación normal y un microburst. */

const { analyzeWindshear } = require("./windshear");

const normalApproach = [
  { tSec: 0, altitudeFt: 1500, headwindKt: 12, verticalWindFpm: -100 },
  { tSec: 10, altitudeFt: 1100, headwindKt: 11, verticalWindFpm: -80 },
  { tSec: 20, altitudeFt: 700, headwindKt: 10, verticalWindFpm: -50 },
  { tSec: 30, altitudeFt: 300, headwindKt: 9, verticalWindFpm: 0 },
];

// Microburst clásico: primero sube el viento de frente (el avión "flota"),
// luego corriente descendente y al final viento de cola: se pierde todo.
const microburstApproach = [
  { tSec: 0, altitudeFt: 1200, headwindKt: 10, verticalWindFpm: 0 },
  { tSec: 8, altitudeFt: 950, headwindKt: 24, verticalWindFpm: 300 },
  { tSec: 16, altitudeFt: 700, headwindKt: 6, verticalWindFpm: -1400 },
  { tSec: 24, altitudeFt: 450, headwindKt: -14, verticalWindFpm: -900 },
];

const gustyTakeoff = [
  { tSec: 0, altitudeFt: 0, headwindKt: 18, verticalWindFpm: 0 },
  { tSec: 6, altitudeFt: 200, headwindKt: 10, verticalWindFpm: -300 },
  { tSec: 12, altitudeFt: 500, headwindKt: 6, verticalWindFpm: -200 },
];

for (const [name, samples, phase] of [
  ["Aproximación normal", normalApproach, "approach"],
  ["Aproximación con microburst", microburstApproach, "approach"],
  ["Despegue con rachas", gustyTakeoff, "takeoff"],
]) {
  const r = analyzeWindshear(samples, { phase });
  console.log(`\n== ${name} ==`);
  console.log(
    `Alerta: ${r.alert} | pérdida de viento de frente: ${r.headwindLossKt} kt ` +
      `(de t=${r.lossFromSec}s a t=${r.lossToSec}s) | ritmo máximo: ` +
      `${r.fastestLossRateKtPerSec} kt/s | peor descendente: ${r.worstDowndraftFpm} pies/min`,
  );
  console.log(`Recomendación: ${r.recommendation}`);
}
