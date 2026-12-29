"use strict";

/**
 * Detector educativo de cizalladura de viento (windshear) en despegue y
 * aterrizaje.
 *
 * Idea central: un microburst o una cizalladura fuerte hace que el avión
 * pase en pocos segundos de viento de frente (que ayuda a la sustentación)
 * a viento de cola (que la quita). Si el piloto no reacciona, la velocidad
 * indicada cae y el avión se hunde cerca del suelo, donde no hay margen.
 *
 * Este módulo analiza una serie de muestras tomadas en orden de vuelo:
 *   { tSec, altitudeFt, headwindKt, verticalWindFpm }
 * - headwindKt: positivo = viento de frente, negativo = viento de cola.
 * - verticalWindFpm: positivo = corriente ascendente, negativo = descendente.
 *
 * No es un sistema certificado de aviónica: es una herramienta de práctica
 * para entender el fenómeno y ensayar la decisión (seguir, frustrar la
 * aproximación o demorar el despegue).
 */

const DEFAULTS = {
  // Pérdida total de viento de frente (de pico a valle) que dispara cada nivel.
  cautionLossKt: 10,
  warningLossKt: 15,
  severeLossKt: 25,
  // Corriente descendente (pies/min, valor negativo) de cada nivel.
  cautionDowndraftFpm: -500,
  warningDowndraftFpm: -1000,
  severeDowndraftFpm: -1500,
  // Por debajo de esta altura una alerta pesa más: no hay margen de recuperación.
  lowAltitudeFt: 1000,
};

function validateSamples(samples) {
  if (!Array.isArray(samples) || samples.length < 2) {
    throw new TypeError("Se necesitan al menos dos muestras en orden de vuelo.");
  }
  let previousT = -Infinity;
  for (const [i, s] of samples.entries()) {
    for (const field of ["tSec", "altitudeFt", "headwindKt"]) {
      if (!Number.isFinite(s[field])) {
        throw new TypeError(`Muestra ${i}: ${field} debe ser un número finito.`);
      }
    }
    if (s.verticalWindFpm !== undefined && !Number.isFinite(s.verticalWindFpm)) {
      throw new TypeError(`Muestra ${i}: verticalWindFpm debe ser un número finito.`);
    }
    if (s.tSec <= previousT) {
      throw new RangeError(`Muestra ${i}: tSec debe crecer en orden de vuelo.`);
    }
    previousT = s.tSec;
  }
}

/**
 * Mayor pérdida de viento de frente de pico a valle: se recorre la serie
 * recordando el máximo visto y midiendo cuánto se ha caído desde él.
 * Devuelve también en qué intervalo ocurrió.
 */
function peakToTroughLoss(samples) {
  let peak = samples[0];
  let worst = { lossKt: 0, from: samples[0], to: samples[0] };
  for (const s of samples.slice(1)) {
    if (s.headwindKt > peak.headwindKt) peak = s;
    const loss = peak.headwindKt - s.headwindKt;
    if (loss > worst.lossKt) worst = { lossKt: loss, from: peak, to: s };
  }
  return worst;
}

/** Pérdida más rápida entre muestras consecutivas, en nudos por segundo. */
function fastestLossRate(samples) {
  let worst = { rateKtPerSec: 0, from: samples[0], to: samples[0] };
  for (let i = 1; i < samples.length; i++) {
    const dt = samples[i].tSec - samples[i - 1].tSec;
    const rate = (samples[i - 1].headwindKt - samples[i].headwindKt) / dt;
    if (rate > worst.rateKtPerSec) {
      worst = { rateKtPerSec: rate, from: samples[i - 1], to: samples[i] };
    }
  }
  return worst;
}

const LEVELS = ["NORMAL", "CAUTION", "WARNING", "SEVERE"];

function levelFor(value, thresholds, higherIsWorse) {
  // thresholds: [caution, warning, severe]
  let level = 0;
  thresholds.forEach((limit, i) => {
    const hit = higherIsWorse ? value >= limit : value <= limit;
    if (hit) level = i + 1;
  });
  return level;
}

/**
 * Analiza una serie de muestras.
 * options.phase: "approach" (aterrizaje) o "takeoff" (despegue).
 */
function analyzeWindshear(samples, options = {}) {
  validateSamples(samples);
  const cfg = { ...DEFAULTS, ...options };
  const phase = options.phase === "takeoff" ? "takeoff" : "approach";

  const loss = peakToTroughLoss(samples);
  const rate = fastestLossRate(samples);
  const downdrafts = samples.map((s) => s.verticalWindFpm ?? 0);
  const worstDowndraftFpm = Math.min(...downdrafts);
  const minAltitudeFt = Math.min(...samples.map((s) => s.altitudeFt));

  let level = Math.max(
    levelFor(loss.lossKt, [cfg.cautionLossKt, cfg.warningLossKt, cfg.severeLossKt], true),
    levelFor(
      worstDowndraftFpm,
      [cfg.cautionDowndraftFpm, cfg.warningDowndraftFpm, cfg.severeDowndraftFpm],
      false,
    ),
  );

  // Cerca del suelo la misma cizalladura es más peligrosa: si ya hay aviso
  // (WARNING o más) por debajo de lowAltitudeFt, se sube un nivel.
  const lowAltitude = minAltitudeFt < cfg.lowAltitudeFt;
  if (lowAltitude && level >= 2 && level < 3) level += 1;

  const alert = LEVELS[level];
  const recommendations = {
    NORMAL: "Sin cizalladura significativa: continuar y seguir vigilando el viento.",
    CAUTION:
      "Cizalladura leve: aumentar la velocidad de referencia según el manual y estar listo para frustrar.",
    WARNING:
      phase === "takeoff"
        ? "Cizalladura fuerte: demorar el despegue hasta que pase el fenómeno."
        : "Cizalladura fuerte: frustrar la aproximación (go-around) y no intentar aterrizar.",
    SEVERE:
      phase === "takeoff"
        ? "Cizalladura severa tipo microburst: no despegar; esperar y pedir otro reporte de viento."
        : "Cizalladura severa tipo microburst: maniobra de escape inmediata, máxima potencia y frustrar.",
  };

  return {
    alert,
    phase,
    headwindLossKt: round(loss.lossKt),
    lossFromSec: loss.from.tSec,
    lossToSec: loss.to.tSec,
    fastestLossRateKtPerSec: round(rate.rateKtPerSec),
    worstDowndraftFpm,
    minAltitudeFt,
    lowAltitude,
    recommendation: recommendations[alert],
  };
}

function round(x) {
  return Math.round(x * 10) / 10;
}

module.exports = { analyzeWindshear, peakToTroughLoss, fastestLossRate, DEFAULTS };
