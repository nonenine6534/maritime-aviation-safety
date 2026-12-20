// Planificador de combustible de emergencia para aviación
// --------------------------------------------------------
// Ayuda a decidir si un vuelo puede continuar al destino, debe desviarse
// al aeropuerto alternativo o declarar emergencia por combustible,
// siguiendo la lógica habitual de planificación (tipo ICAO):
//
//   combustible requerido = rodaje + viaje + contingencia
//                          + alternativo + reserva final (espera)
//
// y el concepto de "bingo fuel": el combustible mínimo con el que hay
// que abandonar el destino y dirigirse al alternativo para aterrizar
// allí todavía con la reserva final intacta.
//
// Es una herramienta educativa de prevención: no sustituye el manual
// de operaciones ni los cálculos oficiales de despacho.

"use strict";

// Reserva final por defecto: 30 min de espera (vuelos IFR típicos).
const RESERVA_FINAL_MIN_DEFECTO = 30;
// Contingencia por defecto: 5 % del combustible de viaje.
const CONTINGENCIA_PCT_DEFECTO = 5;

function validarPositivo(nombre, valor) {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    throw new Error(`${nombre} debe ser un número >= 0 (recibido: ${valor})`);
  }
}

/**
 * Calcula el combustible requerido para un vuelo.
 * Todos los consumos van en kg y el consumo horario en kg/h.
 *
 * @param {object} datos
 * @param {number} datos.combustibleViajeKg   viaje destino (sin contingencia)
 * @param {number} datos.combustibleAlternativoKg  destino -> alternativo
 * @param {number} datos.consumoEsperaKgH     consumo en espera (holding)
 * @param {number} [datos.rodajeKg]           rodaje en tierra
 * @param {number} [datos.contingenciaPct]    % sobre el viaje (def. 5)
 * @param {number} [datos.reservaFinalMin]    minutos de reserva final (def. 30)
 */
function combustibleRequerido(datos) {
  const {
    combustibleViajeKg,
    combustibleAlternativoKg,
    consumoEsperaKgH,
    rodajeKg = 0,
    contingenciaPct = CONTINGENCIA_PCT_DEFECTO,
    reservaFinalMin = RESERVA_FINAL_MIN_DEFECTO,
  } = datos;

  validarPositivo("combustibleViajeKg", combustibleViajeKg);
  validarPositivo("combustibleAlternativoKg", combustibleAlternativoKg);
  validarPositivo("consumoEsperaKgH", consumoEsperaKgH);
  validarPositivo("rodajeKg", rodajeKg);
  validarPositivo("contingenciaPct", contingenciaPct);
  validarPositivo("reservaFinalMin", reservaFinalMin);

  const contingenciaKg = (combustibleViajeKg * contingenciaPct) / 100;
  const reservaFinalKg = (consumoEsperaKgH * reservaFinalMin) / 60;
  const totalKg =
    rodajeKg +
    combustibleViajeKg +
    contingenciaKg +
    combustibleAlternativoKg +
    reservaFinalKg;

  // Bingo: si al llegar al destino queda esto o menos, hay que desviarse
  // ya para aterrizar en el alternativo con la reserva final intacta.
  const bingoKg = combustibleAlternativoKg + reservaFinalKg;

  return {
    rodajeKg,
    viajeKg: combustibleViajeKg,
    contingenciaKg,
    alternativoKg: combustibleAlternativoKg,
    reservaFinalKg,
    totalKg,
    bingoKg,
  };
}

/**
 * Evalúa la situación en vuelo con el combustible actual a bordo.
 *
 * @param {object} datos  los de combustibleRequerido() más:
 * @param {number} datos.combustibleActualKg  combustible a bordo ahora
 * @param {number} datos.combustibleParaDestinoKg  lo que falta quemar
 *        desde la posición actual hasta aterrizar en el destino
 * @returns estado: "OK" | "PRECAUCION" | "DESVIARSE" | "EMERGENCIA"
 */
function evaluarEnVuelo(datos) {
  const req = combustibleRequerido(datos);
  const { combustibleActualKg, combustibleParaDestinoKg } = datos;
  validarPositivo("combustibleActualKg", combustibleActualKg);
  validarPositivo("combustibleParaDestinoKg", combustibleParaDestinoKg);

  // Lo que quedaría al aterrizar en el destino si se continúa.
  const restanteEnDestinoKg = combustibleActualKg - combustibleParaDestinoKg;
  // Autonomía extra en espera una vez en el destino (minutos).
  const esperaExtraMin =
    datos.consumoEsperaKgH > 0
      ? (restanteEnDestinoKg / datos.consumoEsperaKgH) * 60
      : Infinity;

  let estado;
  let mensaje;
  if (restanteEnDestinoKg < req.reservaFinalKg) {
    // Ni siquiera se aterriza en destino con la reserva final:
    // hay que declarar emergencia de combustible (MAYDAY FUEL).
    estado = "EMERGENCIA";
    mensaje =
      "Aterrizar en destino consumiría la reserva final: declarar " +
      "emergencia de combustible y pedir prioridad.";
  } else if (restanteEnDestinoKg <= req.bingoKg) {
    // Se llega al destino, pero ya no se podría ir al alternativo
    // manteniendo la reserva final: punto de decisión alcanzado.
    estado = "DESVIARSE";
    mensaje =
      "Combustible en bingo: desviarse ahora al alternativo o " +
      "comprometerse a aterrizar en destino sin opción de desvío.";
  } else if (restanteEnDestinoKg <= req.bingoKg * 1.15) {
    estado = "PRECAUCION";
    mensaje =
      "Cerca del bingo: vigilar consumo, pedir ruta directa y " +
      "preparar el desvío al alternativo.";
  } else {
    estado = "OK";
    mensaje = "Combustible suficiente para destino, alternativo y reserva.";
  }

  return {
    estado,
    mensaje,
    restanteEnDestinoKg,
    esperaExtraMin,
    bingoKg: req.bingoKg,
    reservaFinalKg: req.reservaFinalKg,
    requerido: req,
  };
}

function formatearInforme(titulo, r) {
  const f = (n) => n.toFixed(0).padStart(6);
  return [
    titulo,
    `  Estado:              ${r.estado}`,
    `  Restante en destino: ${f(r.restanteEnDestinoKg)} kg ` +
      `(~${r.esperaExtraMin.toFixed(0)} min de espera)`,
    `  Bingo (desvío):      ${f(r.bingoKg)} kg`,
    `  Reserva final:       ${f(r.reservaFinalKg)} kg`,
    `  -> ${r.mensaje}`,
  ].join("\n");
}

// Demo ejecutable con datos de ejemplo (un A320 típico, cifras redondas).
function demo() {
  const plan = {
    combustibleViajeKg: 5200, // viaje al destino
    combustibleAlternativoKg: 1400, // destino -> alternativo
    consumoEsperaKgH: 2400, // espera a baja altura
    rodajeKg: 200,
  };
  const req = combustibleRequerido(plan);
  console.log("Plan de combustible (kg):");
  console.log(`  Rodaje:        ${req.rodajeKg}`);
  console.log(`  Viaje:         ${req.viajeKg}`);
  console.log(`  Contingencia:  ${req.contingenciaKg.toFixed(0)} (5 %)`);
  console.log(`  Alternativo:   ${req.alternativoKg}`);
  console.log(`  Reserva final: ${req.reservaFinalKg.toFixed(0)} (30 min)`);
  console.log(`  TOTAL mínimo:  ${req.totalKg.toFixed(0)}`);
  console.log(`  Bingo:         ${req.bingoKg.toFixed(0)}\n`);

  // Tres situaciones en vuelo a 1 h del destino (faltan ~2600 kg).
  const escenarios = [
    ["Vuelo normal", 6800],
    ["Vientos en contra, consumo alto", 4700],
    ["Espera larga por tormenta en destino", 3600],
  ];
  for (const [nombre, actual] of escenarios) {
    const r = evaluarEnVuelo({
      ...plan,
      combustibleActualKg: actual,
      combustibleParaDestinoKg: 2600,
    });
    console.log(formatearInforme(nombre, r) + "\n");
  }
}

if (require.main === module) {
  demo();
}

module.exports = { combustibleRequerido, evaluarEnVuelo, formatearInforme };
