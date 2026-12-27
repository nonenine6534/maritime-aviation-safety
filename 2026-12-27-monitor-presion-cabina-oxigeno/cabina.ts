/**
 * Monitor de presión de cabina y oxígeno suplementario.
 *
 * Herramienta educativa de prevención: vigila la altitud de cabina de un
 * avión presurizado, detecta una descompresión (subida rápida de la
 * altitud de cabina), estima el tiempo útil de conciencia (TUC) a esa
 * altitud y calcula cuántos minutos de oxígeno suplementario quedan
 * según los ocupantes y el flujo por persona.
 *
 * NO es un sistema certificado de aviónica: los umbrales son valores
 * típicos de referencia (aviso ~10 000 ft, máscaras ~14 000 ft) y el
 * TUC es una tabla conservadora de entrenamiento. Nunca sustituye los
 * procedimientos del fabricante ni de la tripulación.
 */

export type NivelAlerta = "normal" | "precaucion" | "alerta" | "critico";

export interface LecturaCabina {
  /** Altitud de vuelo del avión, en pies. */
  altitudAvionFt: number;
  /** Altitud de cabina (presión interior expresada como altitud), en pies. */
  altitudCabinaFt: number;
  /** Régimen de cambio de la altitud de cabina, ft/min (positivo = sube). */
  regimenCabinaFtMin: number;
  /** Personas a bordo que usarían oxígeno suplementario. */
  ocupantes: number;
  /** Oxígeno disponible en el sistema, en litros (a presión ambiente). */
  oxigenoDisponibleLitros: number;
  /** Flujo medio por persona, en litros por minuto. */
  flujoPorPersonaLMin: number;
}

export interface EvaluacionCabina {
  nivel: NivelAlerta;
  mensajes: string[];
  /** Presión interior estimada según atmósfera estándar, en kPa. */
  presionCabinaKpa: number;
  /** Diferencial de presión cabina-exterior, en kPa. */
  diferencialKpa: number;
  /** ¿Deben desplegarse/usarse las máscaras de oxígeno? */
  requiereMascaras: boolean;
  /** ¿Se recomienda descenso de emergencia a altitud segura? */
  descensoEmergencia: boolean;
  /** Tiempo útil de conciencia estimado a la altitud de cabina, en segundos. */
  tiempoUtilConcienciaSeg: number;
  /** Minutos de oxígeno suplementario con los ocupantes y flujo dados. */
  minutosOxigeno: number;
}

// Umbrales típicos de referencia en aviones presurizados.
export const UMBRAL_PRECAUCION_FT = 8000;
export const UMBRAL_ALERTA_FT = 10000;
export const UMBRAL_MASCARAS_FT = 14000;
// Subida de altitud de cabina más rápida que esto sugiere descompresión.
export const REGIMEN_DESCOMPRESION_FT_MIN = 2000;

const PRESION_NIVEL_MAR_KPA = 101.325;
const PIES_A_METROS = 0.3048;

/**
 * Presión atmosférica estándar (ISA, troposfera) para una altitud en pies.
 * Fórmula barométrica: P = P0 * (1 - 2.25577e-5 * h_m) ^ 5.25588
 */
export function presionEstandarKpa(altitudFt: number): number {
  if (!Number.isFinite(altitudFt) || altitudFt < -1500 || altitudFt > 60000) {
    throw new RangeError(`Altitud fuera de rango: ${altitudFt} ft`);
  }
  const hMetros = altitudFt * PIES_A_METROS;
  return PRESION_NIVEL_MAR_KPA * Math.pow(1 - 2.25577e-5 * hMetros, 5.25588);
}

/** Inversa de la anterior: altitud (ft) que corresponde a una presión (kPa). */
export function altitudDesdePresionKpa(presionKpa: number): number {
  if (!Number.isFinite(presionKpa) || presionKpa <= 0 || presionKpa > 110) {
    throw new RangeError(`Presión fuera de rango: ${presionKpa} kPa`);
  }
  const hMetros =
    (1 - Math.pow(presionKpa / PRESION_NIVEL_MAR_KPA, 1 / 5.25588)) / 2.25577e-5;
  return hMetros / PIES_A_METROS;
}

/**
 * Tiempo útil de conciencia (TUC) conservador, en segundos, según la
 * altitud de cabina. Tabla clásica de entrenamiento en hipoxia: por
 * encima de 25 000 ft el margen para ponerse la máscara es de minutos
 * o segundos, por eso el descenso de emergencia no puede esperar.
 */
export function tiempoUtilConcienciaSeg(altitudCabinaFt: number): number {
  if (altitudCabinaFt < 10000) return 3600; // sin límite práctico inmediato
  if (altitudCabinaFt < 15000) return 1800; // ~30 min
  if (altitudCabinaFt < 18000) return 1200; // ~20 min
  if (altitudCabinaFt < 22000) return 600; // ~10 min
  if (altitudCabinaFt < 25000) return 300; // ~5 min
  if (altitudCabinaFt < 28000) return 180; // ~3 min
  if (altitudCabinaFt < 30000) return 90; // ~1.5 min
  if (altitudCabinaFt < 35000) return 45; // 30-60 s
  if (altitudCabinaFt < 40000) return 20; // 15-20 s
  return 12; // 9-12 s a 43 000 ft o más
}

/** Minutos de oxígeno: volumen / (ocupantes * flujo por persona). */
export function minutosOxigeno(
  litros: number,
  ocupantes: number,
  flujoPorPersonaLMin: number,
): number {
  if (ocupantes <= 0) throw new RangeError("Debe haber al menos un ocupante");
  if (flujoPorPersonaLMin <= 0) throw new RangeError("El flujo debe ser positivo");
  if (litros < 0) throw new RangeError("El volumen no puede ser negativo");
  return litros / (ocupantes * flujoPorPersonaLMin);
}

/**
 * Evalúa una lectura de cabina y devuelve nivel de alerta, acciones
 * recomendadas y los cálculos de apoyo (presión, TUC, oxígeno).
 */
export function evaluarCabina(lectura: LecturaCabina): EvaluacionCabina {
  const mensajes: string[] = [];
  let nivel: NivelAlerta = "normal";

  const presionCabinaKpa = presionEstandarKpa(lectura.altitudCabinaFt);
  const diferencialKpa =
    presionCabinaKpa - presionEstandarKpa(lectura.altitudAvionFt);

  const descompresion =
    lectura.regimenCabinaFtMin > REGIMEN_DESCOMPRESION_FT_MIN &&
    lectura.altitudCabinaFt > UMBRAL_PRECAUCION_FT;

  if (lectura.altitudCabinaFt >= UMBRAL_MASCARAS_FT) {
    nivel = "critico";
    mensajes.push(
      `Altitud de cabina ${lectura.altitudCabinaFt} ft: máscaras de oxígeno AHORA.`,
    );
  } else if (lectura.altitudCabinaFt >= UMBRAL_ALERTA_FT) {
    nivel = "alerta";
    mensajes.push(
      `Altitud de cabina ${lectura.altitudCabinaFt} ft supera el aviso de ${UMBRAL_ALERTA_FT} ft.`,
    );
  } else if (lectura.altitudCabinaFt >= UMBRAL_PRECAUCION_FT) {
    nivel = "precaucion";
    mensajes.push(
      `Altitud de cabina alta (${lectura.altitudCabinaFt} ft): revisar presurización.`,
    );
  } else {
    mensajes.push(`Altitud de cabina normal (${lectura.altitudCabinaFt} ft).`);
  }

  if (descompresion) {
    nivel = "critico";
    mensajes.push(
      `Descompresión: la cabina sube a ${lectura.regimenCabinaFtMin} ft/min. ` +
        "Máscaras puestas y descenso de emergencia.",
    );
  }

  if (diferencialKpa < 0) {
    mensajes.push(
      "Diferencial negativo: la presión interior es menor que la exterior; revisar sensores.",
    );
    if (nivel === "normal") nivel = "precaucion";
  }

  const requiereMascaras =
    lectura.altitudCabinaFt >= UMBRAL_MASCARAS_FT || descompresion;
  const descensoEmergencia = nivel === "critico";

  const tuc = tiempoUtilConcienciaSeg(lectura.altitudCabinaFt);
  if (nivel === "alerta" || nivel === "critico") {
    mensajes.push(
      `Tiempo útil de conciencia estimado: ~${tuc} s a esta altitud de cabina.`,
    );
  }

  const minutos = minutosOxigeno(
    lectura.oxigenoDisponibleLitros,
    lectura.ocupantes,
    lectura.flujoPorPersonaLMin,
  );
  if (requiereMascaras) {
    mensajes.push(
      `Oxígeno suplementario: ~${minutos.toFixed(1)} min para ${lectura.ocupantes} ocupantes; ` +
        "descender a 10 000 ft o menos antes de agotarlo.",
    );
    if (minutos < 10) {
      mensajes.push("Oxígeno escaso (<10 min): descenso inmediato prioritario.");
    }
  }

  return {
    nivel,
    mensajes,
    presionCabinaKpa,
    diferencialKpa,
    requiereMascaras,
    descensoEmergencia,
    tiempoUtilConcienciaSeg: tuc,
    minutosOxigeno: minutos,
  };
}
