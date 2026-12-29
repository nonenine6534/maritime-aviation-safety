# Detector de cizalladura de viento (windshear) en despegue y aterrizaje

Proyecto diario de seguridad aérea — 2026-12-29 · JavaScript (Node.js, sin dependencias)

## Qué hace

Analiza una serie de muestras de viento tomadas en orden de vuelo durante una
aproximación o un despegue y clasifica la cizalladura en `NORMAL`, `CAUTION`,
`WARNING` o `SEVERE`, con una recomendación de actuación para cada nivel.

Cada muestra es `{ tSec, altitudeFt, headwindKt, verticalWindFpm }`:

- `headwindKt`: positivo = viento de frente, negativo = viento de cola.
- `verticalWindFpm`: positivo = corriente ascendente, negativo = descendente.

El análisis calcula:

- **Pérdida de viento de frente de pico a valle** (nudos): el paso de viento
  de frente a viento de cola típico de un microburst.
- **Ritmo máximo de pérdida** entre muestras consecutivas (kt/s).
- **Peor corriente descendente** (pies/min).
- Un agravante por **baja altura**: por debajo de 1.000 pies, un `WARNING`
  sube a `SEVERE`, porque no hay margen para recuperar.

Umbrales por defecto (configurables): pérdida de 10/15/25 kt y descendente de
-500/-1.000/-1.500 pies/min para `CAUTION`/`WARNING`/`SEVERE`.

## Qué accidente ayuda a evitar

La cizalladura a baja altura —sobre todo el **microburst** de una tormenta—
ha causado accidentes graves en aproximación: el avión primero gana viento de
frente y "flota", luego entra en la corriente descendente y termina con
viento de cola, perdiendo sustentación justo cuando está cerca del suelo.
Detectar el patrón a tiempo permite frustrar la aproximación (go-around),
ejecutar la maniobra de escape o demorar el despegue, en vez de intentar
aterrizar dentro del fenómeno.

> Herramienta educativa de práctica: no es aviónica certificada ni sustituye
> los sistemas predictivos/reactive de windshear ni el manual del avión.

## Cómo ejecutarlo

Requiere Node.js (probado con Node 24; usa solo la librería estándar).

```bash
node demo.js      # demo con datos de ejemplo
node --test       # pruebas automáticas (7 pruebas)
```

## Ejemplo con datos de prueba

La demo incluye tres escenarios: aproximación normal, aproximación con
microburst (de +24 kt de frente a -14 kt de cola, descendente de -1.400
pies/min) y despegue con rachas. Salida esperada (resumen):

```
== Aproximación normal ==
Alerta: NORMAL | pérdida de viento de frente: 3 kt ...

== Aproximación con microburst ==
Alerta: SEVERE | pérdida de viento de frente: 38 kt (de t=8s a t=24s) ...
Recomendación: Cizalladura severa tipo microburst: maniobra de escape inmediata...

== Despegue con rachas ==
Alerta: CAUTION | pérdida de viento de frente: 12 kt ...
```

## Archivos

- `windshear.js` — lógica de detección (`analyzeWindshear`).
- `demo.js` — escenarios de ejemplo ejecutables.
- `windshear.test.js` — pruebas automáticas con `node --test`.
