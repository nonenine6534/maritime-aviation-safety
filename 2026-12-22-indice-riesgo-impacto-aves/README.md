# Índice de riesgo de impacto de aves

Proyecto diario de seguridad aérea (2026-12-22), en **Python** sin
dependencias externas.

## Qué hace

Combina los factores que hacen peligroso un impacto con aves (*bird
strike*) en un **índice de 0 a 100** con categoría (bajo / moderado /
alto / crítico) y recomendaciones operativas. Los factores, con pesos
que suman 100 para que el cálculo sea auditable:

| Factor | Peso | Idea |
|---|---:|---|
| Masa del ave | 22 | Un ave grande puede dañar motor o parabrisas |
| Tamaño de la bandada | 18 | Muchas aves = impactos múltiples |
| Altura sobre el terreno | 18 | Casi todos los impactos ocurren a baja altura |
| Fase de vuelo | 14 | Despegue/aterrizaje: poca altura y poca maniobra |
| Velocidad del avión | 10 | La energía del impacto crece con v² |
| Época migratoria | 8 | Paso migratorio = más aves en el aire |
| Hora del día | 5 | Amanecer y atardecer concentran actividad |
| Hábitat cercano | 5 | Agua y humedales junto a la pista atraen fauna |

## Qué accidente ayuda a evitar

El impacto con aves es una de las causas clásicas de daño a motores,
parabrisas y fuselaje, especialmente en despegue y aproximación (el
aterrizaje de emergencia en el río Hudson en 2009 empezó con una
bandada de gansos). Un índice transparente ayuda a decidir **antes** de
operar: retrasar la salida, pedir dispersión de fauna, avisar a torre y
a las aeronaves en secuencia, o cambiar de pista/rumbo cuando el riesgo
es alto o crítico.

## Cómo ejecutarlo

```bash
python3 riesgo_aves.py     # demo con datos de ejemplo
python3 -m unittest -v     # pruebas automáticas (11 pruebas)
```

## Ejemplo con datos de prueba

La demo evalúa tres escenarios:

```text
== Despegue al amanecer, bandada de gansos junto a humedal ==
Índice de riesgo: 94.9/100  Categoría: critico
 - Retrasar la salida/llegada hasta dispersar las aves ...
 - Avisar a torre y a las aeronaves en secuencia ...

== Aproximación diurna, palomas sueltas en zona urbana ==
Índice de riesgo: 50.1/100  Categoría: moderado

== Crucero alto, ave solitaria pequeña ==
Índice de riesgo: 21.8/100  Categoría: bajo
```

## Estructura

- `riesgo_aves.py` — modelo `ObservacionAves`, cálculo del índice con
  aportes por factor, recomendaciones y demo ejecutable.
- `test_riesgo_aves.py` — 11 pruebas con `unittest`: peor caso crítico,
  crucero bajo, monotonía de masa/altura/bandada/migración, umbrales de
  categoría, recomendaciones y validación de datos.

> Proyecto educativo de prevención de accidentes; no sustituye los
> programas oficiales de control de fauna ni los procedimientos de
> ningún aeropuerto u operador.
