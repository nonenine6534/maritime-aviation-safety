# Verificador de distancia de despegue y aterrizaje en pista contaminada (TypeScript)

Proyecto diario de seguridad aérea — 2026-12-31.

## Qué hace

A partir de la distancia requerida en pista seca que da el manual del
avión (ya con su margen), corrige por las condiciones reales y compara
contra la distancia disponible (TODA en despegue, LDA en aterrizaje):

- **Estado de la pista (RWYCC)**: código del formato global de reporte
  (GRF), de 6 (seca) a 0 (hielo mojado). Cada código multiplica la
  distancia en seco (mojada ×1,15; agua estancada ×1,60; hielo ×2,40)
  y con RWYCC 0 el veredicto es no operar, sobre la pista que sobre.
- **Viento**: la rodadura crece con el cuadrado de la velocidad respecto
  al suelo, así que el viento de cola castiga más de lo que ayuda el
  mismo viento de frente. Incluye el cálculo de componentes
  (frente/cruzado) desde rumbo de pista y dirección del viento.
- **Viento cruzado**: se comprueba contra un límite que baja al
  empeorar la pista (35 kt en seca, 20 kt con agua estancada, 10 kt en
  hielo), porque con poca fricción lateral el avión deriva.
- **Pendiente**: cuesta arriba acorta el aterrizaje pero alarga el
  despegue; cuesta abajo, al revés.
- **Masa**: en despegue la distancia crece con el cuadrado de la masa;
  en aterrizaje, de forma casi lineal.

Devuelve veredicto (`seguro`, `precaucion` si el margen baja del 15 %
de la disponible, o `no_seguro`), distancia requerida, margen en metros
y %, los factores aplicados y mensajes con la acción sugerida.

## Qué accidente ayuda a evitar

La salida de pista (*runway excursion*), uno de los accidentes más
frecuentes en aviación comercial: aterrizar o despegar con la pista
mojada, con agua estancada o nieve, viento de cola y una masa alta
puede necesitar casi el doble de distancia que en seco. Ver el margen
real antes de la aproximación (o antes de soltar frenos) permite
reducir masa, esperar a que traten la pista, cambiar de pista o
desviarse, en vez de descubrirlo rodando hacia el final.

> Herramienta educativa. No es performance certificada: los factores de
> contaminación y los límites de viento cruzado son valores ilustrativos
> de entrenamiento. La distancia real sale del manual de vuelo / EFB
> del avión y del reporte oficial del aeródromo.

## Cómo ejecutarlo

Requiere Node.js 22.6+ (ejecuta TypeScript directamente, sin compilar;
en Node 22 puede hacer falta `--experimental-strip-types`, activado por
defecto desde Node 23).

```bash
node demo.ts        # demo con cuatro escenarios
node --test test.ts # pruebas automáticas (11)
```

## Ejemplo

El mismo aterrizaje que en seco sobra (1 286 m de 2 400 m), con agua
estancada, viento de cola y cuesta abajo ya no cabe (salida de la demo):

```text
=== 2) Aterrizaje, agua estancada (RWYCC 3) y viento de cola ===
Veredicto: NO_SEGURO
Requerida: 2783 m | Disponible: 2400 m | Margen: -383 m
Factores: contaminación x1.60 · viento x1.06 · pendiente x1.04 · masa x1.05
 - Pista agua estancada, nieve suelta o aguanieve (RWYCC 3): la distancia en seco se multiplica por 1.60.
 - Viento de cola de 4 kt: alarga la rodadura; valorar la pista contraria.
 - No cabe: se requieren 2783 m y hay 2400 m (faltan 383 m). Reducir masa, esperar mejor pista/viento o usar otra pista/aeródromo.
```

## Archivos

- `pista.ts` — lógica: factores por RWYCC/viento/pendiente/masa,
  componentes de viento y evaluación con veredicto.
- `demo.ts` — demo ejecutable con cuatro escenarios.
- `test.ts` — pruebas automáticas (`node:test`, sin dependencias).
