// Rutas meteorológicas seguras para buques.
//
// Dado un grafo de puntos de paso (waypoints), cada uno con el parte
// meteorológico previsto (viento, altura de ola y visibilidad), busca la
// ruta más segura entre dos puertos con el algoritmo de Dijkstra.
//
// La idea clave: el coste de un tramo no es solo su distancia, sino la
// distancia penalizada por el riesgo meteorológico. Así, una ruta un poco
// más larga que rodea una tormenta puede salir "más barata" que la directa
// que la atraviesa. Los tramos con condiciones extremas se consideran
// impracticables y se descartan por completo.
//
// Ayuda a evitar: navegar a ciegas hacia mal tiempo, con riesgo de daños
// al casco y la carga, pérdida de contenedores o, en el peor caso,
// zozobra. Es una herramienta de apoyo a la decisión, no sustituye el
// criterio del capitán ni los partes oficiales.

"use strict";

// Límites duros: por encima de estos valores un tramo no se navega.
const LIMITES = {
  olaMaximaM: 6, // altura significativa de ola, en metros
  vientoMaximoKt: 50, // viento sostenido, en nudos
  visibilidadMinimaKm: 0.5, // visibilidad mínima aceptable
};

// Distancia en millas náuticas entre dos coordenadas (fórmula haversine).
function distanciaMillas(a, b) {
  const R = 3440.065; // radio terrestre en millas náuticas
  const rad = (grados) => (grados * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Riesgo meteorológico de un punto, de 0 (calma) a 100 (temporal).
// Pondera la ola (lo que más castiga al buque), luego el viento y
// por último la mala visibilidad.
function riesgoPunto(meteo) {
  const riesgoOla = Math.min(meteo.olaM / 8, 1) * 55;
  const riesgoViento = Math.min(meteo.vientoKt / 64, 1) * 30;
  const riesgoVisibilidad =
    meteo.visibilidadKm >= 10 ? 0 : (1 - meteo.visibilidadKm / 10) * 15;
  return Math.round((riesgoOla + riesgoViento + riesgoVisibilidad) * 10) / 10;
}

// Clasificación legible del riesgo de un tramo.
function nivelRiesgo(riesgo) {
  if (riesgo < 25) return "bajo";
  if (riesgo < 50) return "moderado";
  if (riesgo < 75) return "alto";
  return "extremo";
}

// ¿Se puede navegar este tramo o las condiciones lo prohíben?
// Se mira el peor de los dos extremos del tramo.
function tramoPracticable(meteoA, meteoB) {
  for (const meteo of [meteoA, meteoB]) {
    if (meteo.olaM > LIMITES.olaMaximaM) return false;
    if (meteo.vientoKt > LIMITES.vientoMaximoKt) return false;
    if (meteo.visibilidadKm < LIMITES.visibilidadMinimaKm) return false;
  }
  return true;
}

// Coste de un tramo: distancia penalizada por el riesgo medio.
// Con riesgo 0 cuesta su distancia; con riesgo 100 cuesta el triple.
function costeTramo(distancia, riesgo) {
  return distancia * (1 + (riesgo / 100) * 2);
}

/**
 * Busca la ruta más segura entre dos puntos del grafo.
 *
 * @param {Object} puntos - { nombre: {lat, lon, meteo:{vientoKt, olaM, visibilidadKm}} }
 * @param {Object} conexiones - { nombre: [nombres vecinos] } (grafo no dirigido)
 * @param {string} origen
 * @param {string} destino
 * @returns {Object|null} ruta con tramos detallados, o null si no hay
 *   ninguna ruta practicable (todo bloqueado por el tiempo).
 */
function rutaSegura(puntos, conexiones, origen, destino) {
  if (!puntos[origen] || !puntos[destino]) {
    throw new Error(`Punto desconocido: ${!puntos[origen] ? origen : destino}`);
  }

  // Dijkstra clásico: coste acumulado mínimo conocido por punto.
  const coste = { [origen]: 0 };
  const previo = {}; // punto -> {desde, tramo}
  const visitados = new Set();
  const pendientes = new Set([origen]);

  while (pendientes.size > 0) {
    // Extrae el pendiente con menor coste acumulado.
    let actual = null;
    for (const nombre of pendientes) {
      if (actual === null || coste[nombre] < coste[actual]) actual = nombre;
    }
    pendientes.delete(actual);
    if (actual === destino) break;
    if (visitados.has(actual)) continue;
    visitados.add(actual);

    for (const vecino of conexiones[actual] || []) {
      const meteoA = puntos[actual].meteo;
      const meteoB = puntos[vecino].meteo;
      if (!tramoPracticable(meteoA, meteoB)) continue; // tramo cerrado

      const distancia = distanciaMillas(puntos[actual], puntos[vecino]);
      const riesgo = (riesgoPunto(meteoA) + riesgoPunto(meteoB)) / 2;
      const nuevoCoste = coste[actual] + costeTramo(distancia, riesgo);

      if (coste[vecino] === undefined || nuevoCoste < coste[vecino]) {
        coste[vecino] = nuevoCoste;
        previo[vecino] = {
          desde: actual,
          tramo: {
            desde: actual,
            hasta: vecino,
            distanciaMillas: Math.round(distancia * 10) / 10,
            riesgo: Math.round(riesgo * 10) / 10,
            nivel: nivelRiesgo(riesgo),
          },
        };
        pendientes.add(vecino);
      }
    }
  }

  if (coste[destino] === undefined) return null; // sin ruta practicable

  // Reconstruye la ruta caminando hacia atrás desde el destino.
  const tramos = [];
  let nodo = destino;
  while (nodo !== origen) {
    tramos.unshift(previo[nodo].tramo);
    nodo = previo[nodo].desde;
  }

  return {
    puntos: [origen, ...tramos.map((t) => t.hasta)],
    tramos,
    distanciaTotalMillas:
      Math.round(tramos.reduce((s, t) => s + t.distanciaMillas, 0) * 10) / 10,
    riesgoMaximo: Math.max(...tramos.map((t) => t.riesgo)),
    costeTotal: Math.round(coste[destino] * 10) / 10,
  };
}

module.exports = {
  LIMITES,
  distanciaMillas,
  riesgoPunto,
  nivelRiesgo,
  tramoPracticable,
  costeTramo,
  rutaSegura,
};
