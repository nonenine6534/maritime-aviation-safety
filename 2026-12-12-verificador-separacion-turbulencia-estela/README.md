# Verificador de separación por turbulencia de estela

Proyecto de seguridad aérea en **C++** que comprueba si un avión que sigue a
otro mantiene la distancia mínima recomendada según la categoría de estela
de ambos (Super / Heavy / Medium / Light), e indica cuánto debe alejarse o
cuánto esperar en despegue si no la cumple.

## Qué accidente ayuda a evitar

La turbulencia de estela (los vórtices que dejan las alas) de un avión pesado
puede volcar o hacer perder el control a un avión ligero que lo sigue
demasiado cerca, sobre todo en despegue y aterrizaje. Por eso el control de
tránsito aéreo aplica separaciones mayores detrás de aviones pesados. Este
programa hace visible esa regla: dado el líder, el seguidor y la distancia
actual, dice si es segura y cuál es el margen.

> Valores de referencia tipo OACI con fines educativos. No usar para
> operaciones reales: siempre manda el AIP local y el control de tránsito.

## Cómo ejecutarlo

```bash
g++ -std=c++17 -Wall -o estela main.cpp
./estela                 # demo con datos de ejemplo
./estela --test          # pruebas automáticas
./estela Heavy Light 4.5 # caso concreto: líder, seguidor, distancia en NM
```

También acepta las categorías en español: `super`, `pesado`, `medio`,
`ligero`. El programa devuelve código de salida `0` si la separación es
segura y `2` si es insegura, para poder usarlo en scripts.

## Ejemplo

```text
$ ./estela
=== Verificador de turbulencia de estela (demo) ===

Light detras de Heavy a 4.5 NM -> minima 6 NM | INSEGURO (margen -1.5 NM) | alejarse 1.5 NM mas | en despegue esperar 120 s
Light detras de Heavy a 6.5 NM -> minima 6 NM | SEGURO (margen 0.5 NM) | en despegue esperar 120 s
Medium detras de Super a 6 NM -> minima 7 NM | INSEGURO (margen -1 NM) | alejarse 1 NM mas | en despegue esperar 180 s
Light detras de Medium a 5 NM -> minima 5 NM | SEGURO (margen 0 NM) | en despegue esperar 120 s
Heavy detras de Light a 3.5 NM -> minima 3 NM | SEGURO (margen 0.5 NM)
```

## Tabla de referencia usada (aproximación, NM)

| Líder \ Seguidor | Super | Heavy | Medium | Light |
|---|---|---|---|---|
| Super  | 6 | 6 | 7 | 8 |
| Heavy  | 3 | 4 | 5 | 6 |
| Medium | 3 | 3 | 3 | 5 |
| Light  | 3 | 3 | 3 | 3 |

Sin requisito especial por estela se usa la separación radar típica de 3 NM.
En despegue se aplica además una espera de 120 s (180 s tras un Super)
cuando el seguidor es más ligero que el líder.
