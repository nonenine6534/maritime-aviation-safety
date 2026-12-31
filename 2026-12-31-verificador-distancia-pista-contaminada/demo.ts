/**
 * Demo del verificador de distancia en pista contaminada.
 * Ejecutar: node demo.ts
 */
import { evaluarOperacion, componentesViento, type DatosOperacion } from "./pista.ts";

function mostrar(titulo: string, d: DatosOperacion): void {
  const e = evaluarOperacion(d);
  console.log(`\n=== ${titulo} ===`);
  console.log(`Veredicto: ${e.veredicto.toUpperCase()}`);
  console.log(
    `Requerida: ${Number.isFinite(e.distanciaRequeridaM) ? e.distanciaRequeridaM.toFixed(0) + " m" : "—"} | ` +
      `Disponible: ${d.distanciaDisponibleM} m | Margen: ${Number.isFinite(e.margenM) ? e.margenM.toFixed(0) + " m" : "—"}`,
  );
  console.log(
    `Factores: contaminación ${Number.isFinite(e.factorContaminacion) ? "x" + e.factorContaminacion.toFixed(2) : "no operar"} · viento x${e.factorViento.toFixed(2)} · ` +
      `pendiente x${e.factorPendiente.toFixed(2)} · masa x${e.factorMasa.toFixed(2)}`,
  );
  for (const m of e.mensajes) console.log(` - ${m}`);
}

// 1) Aterrizaje en pista seca con viento de frente: sobra pista.
mostrar("1) Aterrizaje, pista seca (RWYCC 6)", {
  operacion: "aterrizaje",
  distanciaSecaM: 1500,
  distanciaDisponibleM: 2400,
  rwycc: 6,
  velocidadReferenciaKt: 135,
  vientoFrenteKt: 10,
  vientoCruzadoKt: 5,
  pendientePct: 0,
  relacionMasa: 1,
});

// 2) El mismo aterrizaje con agua estancada y viento de cola: ya no cabe.
//    El viento viene de 200° a 12 kt y la pista en uso es la 09 (090°).
const viento = componentesViento(90, 200, 12);
mostrar("2) Aterrizaje, agua estancada (RWYCC 3) y viento de cola", {
  operacion: "aterrizaje",
  distanciaSecaM: 1500,
  distanciaDisponibleM: 2400,
  rwycc: 3,
  velocidadReferenciaKt: 135,
  vientoFrenteKt: viento.frenteKt,
  vientoCruzadoKt: viento.cruzadoKt,
  pendientePct: -0.5,
  relacionMasa: 1.05,
});

// 3) Despegue pesado en nieve compactada, cuesta arriba: margen justo.
mostrar("3) Despegue, nieve compactada (RWYCC 4), pesado y cuesta arriba", {
  operacion: "despegue",
  distanciaSecaM: 1800,
  distanciaDisponibleM: 3000,
  rwycc: 4,
  velocidadReferenciaKt: 150,
  vientoFrenteKt: 5,
  vientoCruzadoKt: 12,
  pendientePct: 1,
  relacionMasa: 1.1,
});

// 4) Hielo mojado: no operar, sin importar la longitud.
mostrar("4) Aterrizaje, hielo mojado (RWYCC 0)", {
  operacion: "aterrizaje",
  distanciaSecaM: 1200,
  distanciaDisponibleM: 3500,
  rwycc: 0,
  velocidadReferenciaKt: 130,
  vientoFrenteKt: 8,
  vientoCruzadoKt: 2,
  pendientePct: 0,
  relacionMasa: 1,
});
