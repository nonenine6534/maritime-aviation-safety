/** Demo ejecutable: tres escenarios de cabina, de crucero a descompresión. */
import { evaluarCabina, type LecturaCabina } from "./cabina.ts";

const escenarios: Array<{ nombre: string; lectura: LecturaCabina }> = [
  {
    nombre: "1) Crucero normal a 35 000 ft",
    lectura: {
      altitudAvionFt: 35000,
      altitudCabinaFt: 6000,
      regimenCabinaFtMin: 300,
      ocupantes: 150,
      oxigenoDisponibleLitros: 4500,
      flujoPorPersonaLMin: 2,
    },
  },
  {
    nombre: "2) Falla lenta de presurización (cabina a 11 500 ft)",
    lectura: {
      altitudAvionFt: 35000,
      altitudCabinaFt: 11500,
      regimenCabinaFtMin: 800,
      ocupantes: 150,
      oxigenoDisponibleLitros: 4500,
      flujoPorPersonaLMin: 2,
    },
  },
  {
    nombre: "3) Descompresión rápida a 35 000 ft",
    lectura: {
      altitudAvionFt: 35000,
      altitudCabinaFt: 28000,
      regimenCabinaFtMin: 9000,
      ocupantes: 150,
      oxigenoDisponibleLitros: 4500,
      flujoPorPersonaLMin: 2,
    },
  },
];

for (const { nombre, lectura } of escenarios) {
  const r = evaluarCabina(lectura);
  console.log(`\n=== ${nombre} ===`);
  console.log(`Nivel: ${r.nivel.toUpperCase()}`);
  console.log(
    `Presión de cabina: ${r.presionCabinaKpa.toFixed(1)} kPa | ` +
      `Diferencial: ${r.diferencialKpa.toFixed(1)} kPa`,
  );
  console.log(
    `Máscaras: ${r.requiereMascaras ? "SÍ" : "no"} | ` +
      `Descenso de emergencia: ${r.descensoEmergencia ? "SÍ" : "no"} | ` +
      `TUC: ~${r.tiempoUtilConcienciaSeg} s | ` +
      `Oxígeno: ~${r.minutosOxigeno.toFixed(1)} min`,
  );
  for (const mensaje of r.mensajes) console.log(` - ${mensaje}`);
}
