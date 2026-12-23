"use strict";

/**
 * Calculadora de riesgo de fatiga de tripulaciones
 * -------------------------------------------------
 * Estima, con un modelo transparente y educativo, el riesgo de fatiga de
 * un tripulante de barco (también aplicable a personal de aviación) a
 * partir de su sueño, sus horas despierto y de servicio, las guardias
 * nocturnas consecutivas y la hora circadiana de la guardia.
 *
 * Además comprueba de forma simplificada los mínimos de descanso del
 * convenio STCW (marítimo): al menos 10 h de descanso en cualquier
 * periodo de 24 h y 77 h en cualquier periodo de 7 días.
 *
 * Herramienta educativa de prevención: no sustituye los sistemas
 * oficiales de gestión de la fatiga ni la normativa aplicable.
 */

function numeroValido(nombre, valor, minimo, maximo) {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    throw new TypeError(`${nombre} debe ser un número finito`);
  }
  if (valor < minimo || valor > maximo) {
    throw new RangeError(`${nombre} debe estar entre ${minimo} y ${maximo}`);
  }
  return valor;
}

/** Puntos por déficit de sueño en las últimas 24 h (ideal: 8 h o más). */
function puntosSueno(horasSueno24h) {
  const deficit = Math.max(0, 8 - horasSueno24h);
  return Math.min(40, deficit * 8);
}

/** Puntos por tiempo continuo despierto (sin penalización hasta 12 h). */
function puntosDespierto(horasDespierto) {
  return Math.min(25, Math.max(0, horasDespierto - 12) * 3);
}

/** Puntos por carga de servicio en 24 h (sin penalización hasta 12 h). */
function puntosServicio(horasServicio24h) {
  return Math.min(15, Math.max(0, horasServicio24h - 12) * 3);
}

/** Puntos por guardias nocturnas consecutivas (deuda acumulada). */
function puntosGuardiasNocturnas(guardias) {
  return Math.min(16, guardias * 4);
}

/**
 * Puntos circadianos: el valle de alerta más profundo es de madrugada
 * (02:00-06:00); hay un segundo valle menor a primera hora de la tarde.
 */
function puntosCircadianos(horaInicioGuardia) {
  if (horaInicioGuardia >= 2 && horaInicioGuardia < 6) return 10;
  if (horaInicioGuardia >= 14 && horaInicioGuardia < 16) return 5;
  return 0;
}

function nivelDesdePuntuacion(puntuacion) {
  if (puntuacion < 25) return "BAJO";
  if (puntuacion < 50) return "MODERADO";
  if (puntuacion < 75) return "ALTO";
  return "CRITICO";
}

const RECOMENDACIONES = {
  BAJO: "Apto para la guardia. Mantener la rutina de descanso.",
  MODERADO:
    "Vigilar: siesta corta antes de la guardia, luz y actividad en los " +
    "momentos de baja carga, y relevo puntual.",
  ALTO:
    "No debería asumir una guardia en solitario: reprogramar el turno, " +
    "descanso previo y supervisión adicional en el puente.",
  CRITICO:
    "Retirar de tareas críticas de seguridad hasta completar un descanso " +
    "adecuado; avisar al capitán/oficial responsable.",
};

/**
 * Evalúa el riesgo de fatiga de un tripulante.
 *
 * @param {object} datos
 * @param {number} datos.horasSueno24h        Sueño en las últimas 24 h (0-24)
 * @param {number} datos.horasDespierto       Horas continuas despierto (0-72)
 * @param {number} datos.horasServicio24h     Horas de servicio en 24 h (0-24)
 * @param {number} datos.guardiasNocturnas    Guardias nocturnas seguidas (0-30)
 * @param {number} datos.horaInicioGuardia    Hora local 0-23 de inicio
 * @returns {{puntuacion:number, nivel:string, factores:object,
 *            recomendacion:string}}
 */
function evaluarFatiga(datos) {
  if (!datos || typeof datos !== "object") {
    throw new TypeError("datos debe ser un objeto");
  }
  const sueno = numeroValido("horasSueno24h", datos.horasSueno24h, 0, 24);
  const despierto = numeroValido("horasDespierto", datos.horasDespierto, 0, 72);
  const servicio = numeroValido("horasServicio24h", datos.horasServicio24h, 0, 24);
  const nocturnas = numeroValido("guardiasNocturnas", datos.guardiasNocturnas, 0, 30);
  const hora = numeroValido("horaInicioGuardia", datos.horaInicioGuardia, 0, 23);

  const factores = {
    deficitSueno: puntosSueno(sueno),
    tiempoDespierto: puntosDespierto(despierto),
    cargaServicio: puntosServicio(servicio),
    guardiasNocturnas: puntosGuardiasNocturnas(nocturnas),
    valleCircadiano: puntosCircadianos(hora),
  };

  const suma = Object.values(factores).reduce((a, b) => a + b, 0);
  const puntuacion = Math.min(100, Math.round(suma));
  const nivel = nivelDesdePuntuacion(puntuacion);

  return { puntuacion, nivel, factores, recomendacion: RECOMENDACIONES[nivel] };
}

/**
 * Comprobación simplificada de los mínimos de descanso STCW.
 * @param {object} datos
 * @param {number} datos.descanso24h  Horas de descanso en 24 h (mín. 10)
 * @param {number} datos.descanso7d   Horas de descanso en 7 días (mín. 77)
 * @returns {{cumple:boolean, infracciones:string[]}}
 */
function verificarDescansoSTCW(datos) {
  if (!datos || typeof datos !== "object") {
    throw new TypeError("datos debe ser un objeto");
  }
  const descanso24h = numeroValido("descanso24h", datos.descanso24h, 0, 24);
  const descanso7d = numeroValido("descanso7d", datos.descanso7d, 0, 168);

  const infracciones = [];
  if (descanso24h < 10) {
    infracciones.push(
      `Descanso en 24 h insuficiente: ${descanso24h} h (mínimo STCW: 10 h)`
    );
  }
  if (descanso7d < 77) {
    infracciones.push(
      `Descanso en 7 días insuficiente: ${descanso7d} h (mínimo STCW: 77 h)`
    );
  }
  return { cumple: infracciones.length === 0, infracciones };
}

/** Demo con tres tripulantes de ejemplo. */
function demo() {
  const casos = [
    {
      nombre: "Oficial descansado, guardia de mañana",
      datos: {
        horasSueno24h: 8, horasDespierto: 3, horasServicio24h: 8,
        guardiasNocturnas: 0, horaInicioGuardia: 8,
      },
      descanso: { descanso24h: 12, descanso7d: 84 },
    },
    {
      nombre: "Marinero tras varias guardias nocturnas",
      datos: {
        horasSueno24h: 5.5, horasDespierto: 16, horasServicio24h: 13,
        guardiasNocturnas: 3, horaInicioGuardia: 0,
      },
      descanso: { descanso24h: 10, descanso7d: 77 },
    },
    {
      nombre: "Tripulante agotado en guardia de madrugada",
      datos: {
        horasSueno24h: 3, horasDespierto: 24, horasServicio24h: 16,
        guardiasNocturnas: 5, horaInicioGuardia: 4,
      },
      descanso: { descanso24h: 6, descanso7d: 60 },
    },
  ];

  for (const caso of casos) {
    const r = evaluarFatiga(caso.datos);
    const stcw = verificarDescansoSTCW(caso.descanso);
    console.log(caso.nombre);
    console.log(`  Riesgo: ${r.puntuacion}/100 (${r.nivel})`);
    console.log(
      "  Factores: " +
        Object.entries(r.factores)
          .map(([k, v]) => `${k}=${v}`)
          .join(", ")
    );
    console.log(`  Descanso STCW: ${stcw.cumple ? "cumple" : "NO cumple"}`);
    for (const infraccion of stcw.infracciones) {
      console.log(`    - ${infraccion}`);
    }
    console.log(`  -> ${r.recomendacion}\n`);
  }
}

if (require.main === module) {
  demo();
}

module.exports = { evaluarFatiga, verificarDescansoSTCW, nivelDesdePuntuacion };
