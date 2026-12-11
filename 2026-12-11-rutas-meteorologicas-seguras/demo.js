// Demo: travesía La Habana -> Santiago de Cuba bordeando la costa norte,
// con una tormenta sobre el tramo directo central. La ruta segura debe
// desviarse por el sur aunque sea más larga.
//
// Ejecutar: node demo.js

"use strict";

const { rutaSegura } = require("./rutas");

// Puntos de paso con el parte meteorológico previsto en cada zona.
const puntos = {
  "La Habana": {
    lat: 23.14, lon: -82.36,
    meteo: { vientoKt: 12, olaM: 1.0, visibilidadKm: 20 },
  },
  "Varadero": {
    lat: 23.18, lon: -81.25,
    meteo: { vientoKt: 15, olaM: 1.4, visibilidadKm: 18 },
  },
  // Tormenta sobre el canal: ola de 7 m, tramo impracticable.
  "Cayo Santa María": {
    lat: 22.65, lon: -79.0,
    meteo: { vientoKt: 55, olaM: 7.0, visibilidadKm: 1 },
  },
  "Nuevitas": {
    lat: 21.55, lon: -77.26,
    meteo: { vientoKt: 18, olaM: 1.8, visibilidadKm: 15 },
  },
  // Desvío por el sur, con mar moderada.
  "Cienfuegos": {
    lat: 22.13, lon: -80.45,
    meteo: { vientoKt: 14, olaM: 1.2, visibilidadKm: 20 },
  },
  "Casilda": {
    lat: 21.8, lon: -79.98,
    meteo: { vientoKt: 16, olaM: 1.5, visibilidadKm: 16 },
  },
  "Manzanillo": {
    lat: 20.34, lon: -77.12,
    meteo: { vientoKt: 11, olaM: 0.9, visibilidadKm: 22 },
  },
  "Santiago de Cuba": {
    lat: 19.98, lon: -75.87,
    meteo: { vientoKt: 10, olaM: 0.8, visibilidadKm: 25 },
  },
};

const conexiones = {
  "La Habana": ["Varadero", "Cienfuegos"],
  "Varadero": ["La Habana", "Cayo Santa María", "Cienfuegos"],
  "Cayo Santa María": ["Varadero", "Nuevitas"],
  "Nuevitas": ["Cayo Santa María", "Santiago de Cuba"],
  "Cienfuegos": ["La Habana", "Varadero", "Casilda"],
  "Casilda": ["Cienfuegos", "Manzanillo"],
  "Manzanillo": ["Casilda", "Santiago de Cuba"],
  "Santiago de Cuba": ["Nuevitas", "Manzanillo"],
};

const ruta = rutaSegura(puntos, conexiones, "La Habana", "Santiago de Cuba");

if (!ruta) {
  console.log("Sin ruta practicable: todo bloqueado por el tiempo.");
  console.log("Recomendación: esperar en puerto a que mejore el parte.");
} else {
  console.log("Ruta segura La Habana -> Santiago de Cuba\n");
  for (const tramo of ruta.tramos) {
    console.log(
      `  ${tramo.desde} -> ${tramo.hasta}: ` +
        `${tramo.distanciaMillas} millas, riesgo ${tramo.riesgo} (${tramo.nivel})`
    );
  }
  console.log(
    `\nTotal: ${ruta.distanciaTotalMillas} millas, ` +
      `riesgo máximo ${ruta.riesgoMaximo}`
  );
  console.log(
    "Nota: se evita Cayo Santa María (ola de 7 m, tramo impracticable) " +
      "aunque el desvío por el sur es más largo."
  );
}
