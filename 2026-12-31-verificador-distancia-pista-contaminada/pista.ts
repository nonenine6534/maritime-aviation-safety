/**
 * Verificador de distancia de despegue y aterrizaje en pista contaminada.
 *
 * Herramienta educativa de prevención: a partir de la distancia requerida
 * en pista seca que da el manual del avión (ya con su margen), corrige
 * por estado de la pista (código RWYCC del formato global de reporte,
 * GRF: 6 = seca … 0 = hielo / sin frenado), viento de frente o de cola,
 * pendiente y masa, y compara contra la distancia disponible (TODA en
 * despegue, LDA en aterrizaje). También comprueba el viento cruzado
 * contra un límite que se reduce al empeorar el estado de la pista.
 *
 * NO es una herramienta certificada de performance: los factores de
 * contaminación son valores ilustrativos de entrenamiento. La distancia
 * real sale siempre del manual de vuelo / EFB del avión y del reporte
 * oficial del aeródromo (RWYCC, contaminante y profundidad).
 */

export type Operacion = "despegue" | "aterrizaje";
export type Veredicto = "seguro" | "precaucion" | "no_seguro";

/** Código de condición de pista (RWYCC): 6 seca … 0 hielo. */
export type Rwycc = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DatosOperacion {
  operacion: Operacion;
  /** Distancia requerida en pista seca según el manual, en metros. */
  distanciaSecaM: number;
  /** Distancia disponible: TODA (despegue) o LDA (aterrizaje), en metros. */
  distanciaDisponibleM: number;
  /** Estado de la pista, código RWYCC 0–6. */
  rwycc: Rwycc;
  /** Velocidad de referencia (V1/VR o Vref), en nudos. */
  velocidadReferenciaKt: number;
  /** Componente de viento de frente en nudos (negativo = de cola). */
  vientoFrenteKt: number;
  /** Componente de viento cruzado en nudos (valor absoluto). */
  vientoCruzadoKt: number;
  /** Pendiente de la pista en % (positiva = cuesta arriba en el sentido de uso). */
  pendientePct: number;
  /** Masa actual / masa de referencia del dato del manual (1 = igual). */
  relacionMasa: number;
}

export interface EvaluacionPista {
  veredicto: Veredicto;
  mensajes: string[];
  /** Distancia requerida tras todas las correcciones, en metros. */
  distanciaRequeridaM: number;
  /** Margen sobre la disponible, en metros (negativo = no cabe). */
  margenM: number;
  /** Margen como % de la distancia disponible. */
  margenPct: number;
  factorContaminacion: number;
  factorViento: number;
  factorPendiente: number;
  factorMasa: number;
  /** Límite ilustrativo de viento cruzado para ese RWYCC, en nudos. */
  limiteCruzadoKt: number;
  /** ¿La pista está en condición de no operar (RWYCC 0)? */
  prohibidoOperar: boolean;
}

/**
 * Factor multiplicativo ilustrativo sobre la distancia en seco según el
 * RWYCC. Al bajar el código, el frenado (y en despegue también la
 * aceleración, por resistencia del contaminante) empeora de forma no
 * lineal; con RWYCC 0 no se opera.
 */
export const FACTOR_CONTAMINACION: Record<Rwycc, number> = {
  6: 1.0, // seca
  5: 1.15, // mojada
  4: 1.35, // nieve compactada / mojada resbaladiza
  3: 1.6, // agua estancada, nieve suelta o aguanieve
  2: 1.9, // nieve suelta profunda / contaminante severo
  1: 2.4, // hielo
  0: Number.POSITIVE_INFINITY, // hielo mojado: no operar
};

/** Descripción corta de cada código, para los mensajes. */
export const DESCRIPCION_RWYCC: Record<Rwycc, string> = {
  6: "seca",
  5: "mojada",
  4: "nieve compactada o mojada resbaladiza",
  3: "agua estancada, nieve suelta o aguanieve",
  2: "contaminante severo",
  1: "hielo",
  0: "hielo mojado, sin frenado útil",
};

/**
 * Límite ilustrativo de viento cruzado (kt) según RWYCC: con poca
 * fricción lateral el avión deriva y puede salirse por el costado,
 * así que el límite baja al empeorar la pista.
 */
export const LIMITE_CRUZADO_KT: Record<Rwycc, number> = {
  6: 35,
  5: 30,
  4: 25,
  3: 20,
  2: 15,
  1: 10,
  0: 0,
};

/** Por debajo de este margen (%) el veredicto baja a "precaucion". */
export const MARGEN_PRECAUCION_PCT = 15;

function validar(d: DatosOperacion): void {
  if (!(d.distanciaSecaM > 0)) throw new RangeError("distanciaSecaM debe ser > 0");
  if (!(d.distanciaDisponibleM > 0)) throw new RangeError("distanciaDisponibleM debe ser > 0");
  if (!(d.velocidadReferenciaKt > 0)) throw new RangeError("velocidadReferenciaKt debe ser > 0");
  if (!(d.relacionMasa > 0)) throw new RangeError("relacionMasa debe ser > 0");
  if (d.vientoCruzadoKt < 0) throw new RangeError("vientoCruzadoKt es un valor absoluto (>= 0)");
  if (!Number.isInteger(d.rwycc) || d.rwycc < 0 || d.rwycc > 6) {
    throw new RangeError("rwycc debe ser un entero entre 0 y 6");
  }
}

/**
 * Factor por viento: la distancia de rodadura crece con el cuadrado de
 * la velocidad respecto al suelo. Con viento de frente la velocidad
 * suelo al alcanzar Vref (o al tocar) es menor; de cola, mayor.
 */
export function factorViento(velocidadReferenciaKt: number, vientoFrenteKt: number): number {
  const velocidadSuelo = velocidadReferenciaKt - vientoFrenteKt;
  if (velocidadSuelo <= 0) throw new RangeError("viento de frente mayor que la velocidad de referencia");
  const razon = velocidadSuelo / velocidadReferenciaKt;
  return razon * razon;
}

/**
 * Factor por pendiente: cuesta arriba acorta el aterrizaje (ayuda a
 * frenar) pero alarga el despegue (cuesta acelerar); cuesta abajo, al
 * revés. Aproximación lineal de entrenamiento: 8 % de distancia por
 * cada 1 % de pendiente.
 */
export function factorPendiente(operacion: Operacion, pendientePct: number): number {
  const signo = operacion === "aterrizaje" ? -1 : 1;
  return Math.max(0.5, 1 + signo * 0.08 * pendientePct);
}

/**
 * Factor por masa: en despegue la distancia crece aproximadamente con
 * el cuadrado de la masa (más peso y menos aceleración); en aterrizaje,
 * de forma casi lineal (Vref sube con la raíz de la masa y la energía
 * a disipar con su cuadrado).
 */
export function factorMasa(operacion: Operacion, relacionMasa: number): number {
  return operacion === "despegue" ? relacionMasa * relacionMasa : relacionMasa;
}

/**
 * Componentes de viento respecto a la pista.
 * @param rumboPistaDeg rumbo de la pista en uso (0–360)
 * @param direccionVientoDeg dirección DE donde viene el viento (0–360)
 * @param velocidadKt velocidad del viento en nudos
 * @returns frente (positivo = de frente) y cruzado (valor absoluto)
 */
export function componentesViento(
  rumboPistaDeg: number,
  direccionVientoDeg: number,
  velocidadKt: number,
): { frenteKt: number; cruzadoKt: number } {
  const angulo = ((direccionVientoDeg - rumboPistaDeg) * Math.PI) / 180;
  return {
    frenteKt: velocidadKt * Math.cos(angulo),
    cruzadoKt: Math.abs(velocidadKt * Math.sin(angulo)),
  };
}

/** Evalúa si la operación cabe en la pista con las condiciones dadas. */
export function evaluarOperacion(d: DatosOperacion): EvaluacionPista {
  validar(d);
  const mensajes: string[] = [];
  const prohibidoOperar = d.rwycc === 0;
  const limiteCruzadoKt = LIMITE_CRUZADO_KT[d.rwycc];
  const fContaminacion = FACTOR_CONTAMINACION[d.rwycc];
  const fViento = factorViento(d.velocidadReferenciaKt, d.vientoFrenteKt);
  const fPendiente = factorPendiente(d.operacion, d.pendientePct);
  const fMasa = factorMasa(d.operacion, d.relacionMasa);

  if (prohibidoOperar) {
    mensajes.push(
      "RWYCC 0 (hielo mojado, sin frenado útil): no operar. Esperar tratamiento de la pista o usar otro aeródromo.",
    );
    return {
      veredicto: "no_seguro",
      mensajes,
      distanciaRequeridaM: Number.POSITIVE_INFINITY,
      margenM: Number.NEGATIVE_INFINITY,
      margenPct: Number.NEGATIVE_INFINITY,
      factorContaminacion: fContaminacion,
      factorViento: fViento,
      factorPendiente: fPendiente,
      factorMasa: fMasa,
      limiteCruzadoKt,
      prohibidoOperar,
    };
  }

  const distanciaRequeridaM = d.distanciaSecaM * fContaminacion * fViento * fPendiente * fMasa;
  const margenM = d.distanciaDisponibleM - distanciaRequeridaM;
  const margenPct = (margenM / d.distanciaDisponibleM) * 100;

  if (d.rwycc <= 3) {
    mensajes.push(
      `Pista ${DESCRIPCION_RWYCC[d.rwycc]} (RWYCC ${d.rwycc}): la distancia en seco se multiplica por ${fContaminacion.toFixed(2)}.`,
    );
  }
  if (d.vientoFrenteKt < 0) {
    mensajes.push(
      `Viento de cola de ${Math.abs(d.vientoFrenteKt).toFixed(0)} kt: alarga la rodadura; valorar la pista contraria.`,
    );
  }
  const cruzadoExcedido = d.vientoCruzadoKt > limiteCruzadoKt;
  if (cruzadoExcedido) {
    mensajes.push(
      `Viento cruzado ${d.vientoCruzadoKt.toFixed(0)} kt supera el límite de ${limiteCruzadoKt} kt para RWYCC ${d.rwycc}: riesgo de salida lateral.`,
    );
  }

  let veredicto: Veredicto;
  if (margenM < 0 || cruzadoExcedido) {
    veredicto = "no_seguro";
    if (margenM < 0) {
      mensajes.push(
        `No cabe: se requieren ${distanciaRequeridaM.toFixed(0)} m y hay ${d.distanciaDisponibleM.toFixed(0)} m (faltan ${Math.abs(margenM).toFixed(0)} m). Reducir masa, esperar mejor pista/viento o usar otra pista/aeródromo.`,
      );
    }
  } else if (margenPct < MARGEN_PRECAUCION_PCT) {
    veredicto = "precaucion";
    mensajes.push(
      `Cabe con poco margen: ${margenM.toFixed(0)} m (${margenPct.toFixed(1)} % de la disponible). Cualquier empeoramiento de pista o viento lo deja fuera.`,
    );
  } else {
    veredicto = "seguro";
    mensajes.push(
      `Cabe con margen: ${margenM.toFixed(0)} m (${margenPct.toFixed(1)} % de la disponible).`,
    );
  }

  return {
    veredicto,
    mensajes,
    distanciaRequeridaM,
    margenM,
    margenPct,
    factorContaminacion: fContaminacion,
    factorViento: fViento,
    factorPendiente: fPendiente,
    factorMasa: fMasa,
    limiteCruzadoKt,
    prohibidoOperar,
  };
}
