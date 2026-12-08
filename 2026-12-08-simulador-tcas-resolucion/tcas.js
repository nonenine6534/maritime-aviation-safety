// simulador-tcas-resolucion — tcas.js
//
// Simulador simplificado de avisos de resolución tipo TCAS II.
//
// Qué modela (versión didáctica, no es el algoritmo real de TCAS II):
//   - Cada aeronave tiene posición horizontal (x, y en millas náuticas),
//     altitud (pies), velocidad vertical (pies/min) y velocidad horizontal.
//   - Para cada intruso se calcula:
//       * tau: tiempo estimado hasta el punto de máximo acercamiento (CPA),
//         en segundos, a partir de la distancia horizontal y la velocidad
//         de cierre.
//       * Separación vertical prevista en el CPA.
//   - Si tau es menor que el umbral y la separación vertical prevista es
//     pequeña, se emite un aviso:
//       * Traffic Advisory (TA): "tráfico, tráfico" — solo vigilancia.
//       * Resolution Advisory (RA): maniobra vertical obligatoria
//         (CLIMB / DESCEND / LEVEL OFF / MONITOR VERTICAL SPEED).
//   - El sentido del RA se elige para ALEJARSE del intruso: si el intruso
//     está por encima, se ordena descender; si está por debajo, ascender.
//     Si las altitudes son casi iguales, se elige el sentido con más
//     margen vertical libre.
//
// Umbrales usados (simplificados, valores típicos de TCAS II a baja altitud):
//   TA_TAU = 40 s, RA_TAU = 25 s, separación vertical mínima 600 pies.
//
// Accidente que ayuda a evitar: colisión en el aire entre dos aeronaves
// que vuelan en el mismo espacio aéreo (mid-air collision).
//
// Uso: node demo.js        -> corre los escenarios de ejemplo
//      node test.js        -> corre las pruebas automáticas
'use strict';

// Umbrales de aviso (segundos y pies)
const TA_TAU = 40;   // Traffic Advisory si tau < 40 s
const RA_TAU = 25;   // Resolution Advisory si tau < 25 s
const MIN_SEPARACION_VERTICAL = 600; // pies: por debajo, hay conflicto
const RA_OBJETIVO_SEPARACION = 700;  // pies que el RA busca garantizar

/**
 * Aeronave.
 * @param {Object} o
 * @param {string} o.id - identificador (p. ej. "PROPIO", "INTRUSO-1")
 * @param {number} o.x - posición este (millas náuticas)
 * @param {number} o.y - posición norte (millas náuticas)
 * @param {number} o.altitud - pies
 * @param {number} o.velVertical - pies por minuto (+ sube, - baja)
 * @param {number} o.vx - velocidad este (nudos)
 * @param {number} o.vy - velocidad norte (nudos)
 */
function Aeronave(o) {
  this.id = o.id;
  this.x = o.x;
  this.y = o.y;
  this.altitud = o.altitud;
  this.velVertical = o.velVertical || 0;
  this.vx = o.vx || 0;
  this.vy = o.vy || 0;
}

/** Distancia horizontal en millas náuticas entre dos aeronaves. */
function distanciaHorizontal(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Velocidad de cierre horizontal en nudos (positiva = se acercan). */
function velocidadCierre(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d === 0) return 0;
  // Componente de la velocidad relativa a lo largo de la línea que las une.
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  return -(rvx * dx + rvy * dy) / d;
}

/**
 * Tiempo hasta el punto de máximo acercamiento (tau) en segundos.
 * Infinity si no se acercan.
 */
function calcularTau(propio, intruso) {
  const cierre = velocidadCierre(propio, intruso); // nudos = nm/h
  if (cierre <= 0) return Infinity;
  const d = distanciaHorizontal(propio, intruso); // nm
  return (d / cierre) * 3600; // segundos
}

/**
 * Separación vertical prevista en el CPA (pies).
 * Se proyecta la diferencia de altitud con las velocidades verticales.
 */
function separacionVerticalEnCPA(propio, intruso, tau) {
  if (!isFinite(tau)) return Math.abs(intruso.altitud - propio.altitud);
  const tMin = tau / 60; // minutos
  const altPropio = propio.altitud + propio.velVertical * tMin;
  const altIntruso = intruso.altitud + intruso.velVertical * tMin;
  return Math.abs(altIntruso - altPropio);
}

/**
 * Decide el sentido del RA: 'CLIMB' o 'DESCEND'.
 * Nos alejamos del intruso: si está por encima, descendemos; si está por
 * debajo, ascendemos. Si las altitudes son casi iguales, elegimos el
 * sentido con más margen (aquí: ascender por defecto, es el sentido
 * estándar cuando no hay preferencia).
 */
function sentidoRA(propio, intruso) {
  const diff = intruso.altitud - propio.altitud; // + intruso arriba
  if (diff > 100) return 'DESCEND';
  if (diff < -100) return 'CLIMB';
  return 'CLIMB';
}

/**
 * Evalúa un intruso y devuelve el aviso que corresponde.
 * @returns {Object} { tipo: 'NONE'|'TA'|'RA', mensaje, tau, separacion, sentido }
 */
function evaluarIntruso(propio, intruso) {
  const tau = calcularTau(propio, intruso);
  const separacion = separacionVerticalEnCPA(propio, intruso, tau);

  if (!isFinite(tau) || tau >= TA_TAU || separacion >= MIN_SEPARACION_VERTICAL) {
    return { tipo: 'NONE', mensaje: 'Sin conflicto', tau, separacion, sentido: null };
  }

  if (tau >= RA_TAU) {
    return {
      tipo: 'TA',
      mensaje: 'TRAFFIC, TRAFFIC — vigilar intruso ' + intruso.id,
      tau, separacion, sentido: null,
    };
  }

  const sentido = sentidoRA(propio, intruso);
  // Velocidad vertical que ordena el RA (pies/min).
  const objetivo = sentido === 'CLIMB' ? 1500 : -1500;
  return {
    tipo: 'RA',
    mensaje: sentido === 'CLIMB'
      ? 'CLIMB, CLIMB — ascender a 1500 pies/min'
      : 'DESCEND, DESCEND — descender a 1500 pies/min',
    tau, separacion, sentido, objetivoVelVertical: objetivo,
  };
}

/**
 * Aplica el RA a la aeronave propia: cambia su velocidad vertical.
 * Devuelve una copia con la nueva velocidad vertical.
 */
function aplicarRA(propio, aviso) {
  if (aviso.tipo !== 'RA') return propio;
  const copia = Object.assign(Object.create(Object.getPrototypeOf(propio)), propio);
  copia.velVertical = aviso.objetivoVelVertical;
  return copia;
}

/**
 * Simula un encuentro paso a paso y registra la evolución.
 * @param {Aeronave} propio
 * @param {Aeronave} intruso
 * @param {number} duracionSeg - segundos a simular
 * @param {number} pasoSeg - paso de simulación en segundos
 * @returns {Array} registro de { t, tau, separacion, tipo, mensaje }
 */
function simularEncuentro(propio, intruso, duracionSeg, pasoSeg) {
  const registro = [];
  let p = propio;
  let it = intruso;
  for (let t = 0; t <= duracionSeg; t += pasoSeg) {
    const aviso = evaluarIntruso(p, it);
    registro.push({
      t,
      tau: aviso.tau,
      separacion: Math.round(aviso.separacion),
      tipo: aviso.tipo,
      mensaje: aviso.mensaje,
    });
    // Si hay RA, la aeronave propia obedece desde este instante.
    if (aviso.tipo === 'RA') p = aplicarRA(p, aviso);
    // Avanzar ambas aeronaves un paso.
    const dtHoras = pasoSeg / 3600;
    const dtMin = pasoSeg / 60;
    p = new Aeronave({
      id: p.id, x: p.x + p.vx * dtHoras, y: p.y + p.vy * dtHoras,
      altitud: p.altitud + p.velVertical * dtMin, velVertical: p.velVertical,
      vx: p.vx, vy: p.vy,
    });
    it = new Aeronave({
      id: it.id, x: it.x + it.vx * dtHoras, y: it.y + it.vy * dtHoras,
      altitud: it.altitud + it.velVertical * dtMin, velVertical: it.velVertical,
      vx: it.vx, vy: it.vy,
    });
  }
  return registro;
}

/**
 * Separación vertical mínima alcanzada durante un encuentro simulado.
 * Útil para comprobar si el RA evitó la colisión.
 */
function separacionMinimaEncuentro(propio, intruso, duracionSeg, pasoSeg) {
  const registro = simularEncuentro(propio, intruso, duracionSeg, pasoSeg);
  let min = Infinity;
  for (const r of registro) min = Math.min(min, r.separacion);
  return min;
}

module.exports = {
  Aeronave,
  distanciaHorizontal,
  velocidadCierre,
  calcularTau,
  separacionVerticalEnCPA,
  evaluarIntruso,
  aplicarRA,
  simularEncuentro,
  separacionMinimaEncuentro,
  TA_TAU,
  RA_TAU,
  MIN_SEPARACION_VERTICAL,
  RA_OBJETIVO_SEPARACION,
};
