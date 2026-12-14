'use strict';

/**
 * Alerta de incursión en pista (runway incursion).
 *
 * Una incursión es la presencia no autorizada de una aeronave, un vehículo
 * o una persona en la zona protegida de una pista. Es una de las causas
 * clásicas de colisiones en tierra: un avión despegando o aterrizando se
 * encuentra de frente con otro avión o un vehículo que cruza la pista.
 *
 * Modelo simplificado (pensado para aprender, no para uso operacional):
 * - La pista es un rectángulo: `x` va de 0 a `lengthM` a lo largo del eje
 *   y `y` es la distancia lateral al eje central (metros).
 * - Cada tráfico (avión o vehículo) tiene posición (x, y), velocidad
 *   (vx, vy) en m/s y la autorización que le dio la torre:
 *   'none' | 'cross' (cruzar) | 'lineup' (alinearse) |
 *   'takeoff' (despegar) | 'land' (aterrizar).
 * - Se comprueba quién está dentro del rectángulo y quién va a entrar
 *   en los próximos segundos si mantiene su rumbo y velocidad.
 */

const CLEARANCES = ['none', 'cross', 'lineup', 'takeoff', 'land'];
const ACTIVE_CLEARANCES = ['lineup', 'takeoff', 'land'];

function validate(runway, traffic) {
  if (!runway || !(runway.lengthM > 0) || !(runway.widthM > 0)) {
    throw new TypeError('La pista necesita lengthM y widthM positivos.');
  }
  if (!Array.isArray(traffic)) {
    throw new TypeError('traffic debe ser un arreglo.');
  }
  for (const t of traffic) {
    if (!t.id || ![t.x, t.y, t.vx, t.vy].every(Number.isFinite)) {
      throw new TypeError(`Tráfico inválido: ${JSON.stringify(t)}`);
    }
    if (!CLEARANCES.includes(t.clearance)) {
      throw new TypeError(`Autorización desconocida para ${t.id}: ${t.clearance}`);
    }
  }
}

/** ¿Está el punto dentro del rectángulo de la pista (con margen lateral)? */
function isOnRunway(runway, x, y, marginM = 0) {
  return x >= 0 && x <= runway.lengthM &&
    Math.abs(y) <= runway.widthM / 2 + marginM;
}

/**
 * Segundos hasta que el tráfico entre en la pista si mantiene velocidad,
 * o null si no entra dentro del horizonte. Muestreo cada 0,5 s: simple y
 * suficiente para una alerta con decenas de segundos de antelación.
 */
function timeToEnter(runway, t, horizonS = 30) {
  if (isOnRunway(runway, t.x, t.y)) return 0;
  for (let s = 0.5; s <= horizonS; s += 0.5) {
    if (isOnRunway(runway, t.x + t.vx * s, t.y + t.vy * s)) return s;
  }
  return null;
}

/**
 * Evalúa la pista y devuelve { status, alerts }.
 * status: 'ALERT' (crítico) | 'CAUTION' (aviso) | 'CLEAR' (sin conflictos).
 * Cada alerta: { severity, code, ids, message, timeToConflictS? }.
 */
function evaluate(runway, traffic, options = {}) {
  validate(runway, traffic);
  const horizonS = options.horizonS ?? 30;
  const alerts = [];

  const occupants = traffic.filter((t) => isOnRunway(runway, t.x, t.y));
  const active = occupants.filter((t) => ACTIVE_CLEARANCES.includes(t.clearance));

  // 1) Ocupación sin autorización: la incursión en sí.
  for (const t of occupants) {
    if (t.clearance === 'none') {
      alerts.push({
        severity: 'critical',
        code: 'UNAUTHORIZED_OCCUPANCY',
        ids: [t.id],
        message: `${t.id} está en la pista ${runway.id} sin autorización.`,
      });
    }
  }

  // 2) Más de un tráfico en pista a la vez. Es crítico si alguno está
  //    alineado, despegando o aterrizando; si solo cruzan, es un aviso.
  if (occupants.length > 1) {
    alerts.push({
      severity: active.length > 0 ? 'critical' : 'warning',
      code: 'MULTIPLE_OCCUPANCY',
      ids: occupants.map((t) => t.id),
      message: `Hay ${occupants.length} tráficos en la pista ${runway.id} a la vez: ` +
        occupants.map((t) => t.id).join(', ') + '.',
    });
  }

  // 3) Entrada prevista: alguien fuera de pista va a entrar pronto.
  for (const t of traffic) {
    if (isOnRunway(runway, t.x, t.y)) continue;
    const eta = timeToEnter(runway, t, horizonS);
    if (eta === null) continue;

    if (t.clearance === 'none') {
      // Sin autorización: crítico si la pista está en uso activo o si
      // la entrada es inminente; en caso contrario, aviso temprano.
      const critical = active.length > 0 || eta <= 10;
      alerts.push({
        severity: critical ? 'critical' : 'warning',
        code: 'PREDICTED_ENTRY',
        ids: [t.id, ...active.map((a) => a.id)],
        timeToConflictS: eta,
        message: `${t.id} entrará en la pista ${runway.id} en ~${eta} s sin autorización` +
          (active.length ? `, con ${active.map((a) => a.id).join(', ')} en uso activo.` : '.'),
      });
    } else if (t.clearance === 'cross' && active.length > 0) {
      // Cruzar con autorización también es peligroso si otro despega/aterriza.
      alerts.push({
        severity: 'warning',
        code: 'CROSSING_WHILE_ACTIVE',
        ids: [t.id, ...active.map((a) => a.id)],
        timeToConflictS: eta,
        message: `${t.id} cruzará la pista ${runway.id} en ~${eta} s mientras ` +
          `${active.map((a) => a.id).join(', ')} está en uso activo.`,
      });
    }
  }

  alerts.sort((a, b) =>
    (a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1));

  const status = alerts.some((a) => a.severity === 'critical') ? 'ALERT'
    : alerts.length > 0 ? 'CAUTION' : 'CLEAR';
  return { status, alerts };
}

module.exports = { evaluate, isOnRunway, timeToEnter, CLEARANCES };
