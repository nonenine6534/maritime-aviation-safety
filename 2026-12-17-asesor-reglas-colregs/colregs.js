"use strict";
/**
 * Asesor de reglas COLREGs (educativo).
 *
 * Clasifica un encuentro entre dos buques de propulsión mecánica a la vista
 * uno del otro según las reglas 13 (alcance), 14 (vuelta encontrada / proa
 * a proa) y 15/17 (cruce) del Reglamento Internacional para Prevenir los
 * Abordajes (COLREGs), e indica quién debe ceder el paso y la maniobra
 * recomendada. Con visibilidad reducida recuerda la regla 19.
 *
 * NO es una ayuda oficial a la navegación: no sustituye el reglamento,
 * el radar/ARPA ni el criterio del oficial de guardia.
 */

// Normaliza un ángulo a [0, 360).
function norm360(deg) {
  return ((deg % 360) + 360) % 360;
}

// Diferencia angular mínima entre dos rumbos, en [0, 180].
function courseDiff(a, b) {
  const d = Math.abs(norm360(a) - norm360(b)) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * @param {object} s
 * @param {number} s.ownCourseDeg    Rumbo propio (grados verdaderos).
 * @param {number} s.otherCourseDeg  Rumbo del otro buque.
 * @param {number} s.bearingToOtherDeg Demora verdadera al otro buque.
 * @param {number} s.distanceNm      Distancia al otro buque (millas náuticas).
 * @param {number} s.ownSpeedKn      Velocidad propia (nudos).
 * @param {number} s.otherSpeedKn    Velocidad del otro buque (nudos).
 * @param {boolean} [s.restrictedVisibility] Visibilidad reducida (regla 19).
 * @returns {{situation:string, rule:string, role:string, action:string,
 *            relativeBearingDeg:number, risk:string}}
 */
function assessEncounter(s) {
  const fields = ["ownCourseDeg", "otherCourseDeg", "bearingToOtherDeg",
    "distanceNm", "ownSpeedKn", "otherSpeedKn"];
  for (const f of fields) {
    if (!Number.isFinite(s[f])) throw new TypeError(`${f} debe ser un número`);
  }
  if (s.distanceNm < 0) throw new RangeError("distanceNm no puede ser negativa");
  if (s.ownSpeedKn < 0 || s.otherSpeedKn < 0) {
    throw new RangeError("las velocidades no pueden ser negativas");
  }

  // Demora relativa: 0 = por la proa, 90 = por estribor, 180 = por la popa,
  // 270 = por babor.
  const rel = norm360(s.bearingToOtherDeg - s.ownCourseDeg);
  const diff = courseDiff(s.ownCourseDeg, s.otherCourseDeg);
  const ahead = rel <= 15 || rel >= 345;          // sector de proa
  const astern = rel >= 165 && rel <= 195;        // sector de popa
  const onStarboard = rel > 0 && rel < 180;       // banda de estribor
  const reciprocal = diff >= 165;                 // rumbos casi opuestos
  const sameDirection = diff <= 45;               // rumbos parecidos

  let situation, rule, role, action;

  if (s.restrictedVisibility) {
    situation = "visibilidad reducida";
    rule = "19";
    role = "sin preferencia (no hay buque que sigue a rumbo)";
    action = "Velocidad de seguridad, señales de niebla y maniobra amplia y " +
      "temprana; evitar caer a babor si el otro está por la proa o por " +
      "estribor, y no caer hacia un buque que está por el través o a popa.";
  } else if (reciprocal && ahead) {
    situation = "vuelta encontrada (proa a proa)";
    rule = "14";
    role = "ambos deben maniobrar";
    action = "Caer a estribor de forma clara y temprana para pasar babor " +
      "con babor.";
  } else if (sameDirection && ahead && s.ownSpeedKn > s.otherSpeedKn) {
    situation = "alcance (nosotros alcanzamos)";
    rule = "13";
    role = "buque que cede el paso";
    action = "Mantenernos apartados de la derrota del buque alcanzado " +
      "hasta estar completamente pasados y libres.";
  } else if (sameDirection && astern && s.otherSpeedKn > s.ownSpeedKn) {
    situation = "alcance (nos alcanzan)";
    rule = "13";
    role = "buque que sigue a rumbo";
    action = "Mantener rumbo y velocidad; el buque que alcanza debe " +
      "mantenerse apartado. Vigilar y estar listo para maniobrar (regla 17).";
  } else if (onStarboard) {
    situation = "cruce (otro por estribor)";
    rule = "15";
    role = "buque que cede el paso";
    action = "Apartarnos de la derrota del otro; si las circunstancias lo " +
      "permiten, evitar cortarle la proa: caer a estribor o reducir velocidad.";
  } else {
    situation = "cruce (otro por babor)";
    rule = "15/17";
    role = "buque que sigue a rumbo";
    action = "Mantener rumbo y velocidad y vigilar; maniobrar si el buque " +
      "que debe ceder no lo hace y el abordaje ya no se evita solo con su " +
      "maniobra (regla 17).";
  }

  // Riesgo orientativo solo por distancia (la clasificación no depende de él).
  const risk = s.distanceNm <= 1 ? "alto"
    : s.distanceNm <= 3 ? "medio" : "bajo";

  return {
    situation, rule, role, action,
    relativeBearingDeg: Math.round(rel * 10) / 10,
    risk,
  };
}

module.exports = { assessEncounter, norm360, courseDiff };
