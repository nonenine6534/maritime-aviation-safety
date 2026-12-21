# Detector de aguas someras por sonda

Proyecto diario de seguridad marítima (C++17, sin dependencias).

## Qué hace

A partir de las lecturas de la ecosonda, el calado del buque y un margen
de seguridad, calcula el **resguardo bajo la quilla** (UKC), detecta si el
fondo se está haciendo más somero mediante regresión lineal sobre las
últimas lecturas y estima **en cuántos minutos** se alcanzaría la
profundidad crítica si se mantiene el rumbo. Clasifica la situación en
`SEGURO`, `PRECAUCION`, `CRITICO` o `VARADA`, con aviso anticipado: aunque
el UKC actual sea cómodo, si la profundidad crítica llegaría dentro del
horizonte (10 min por defecto) ya avisa `PRECAUCION`.

## Qué accidente ayuda a evitar

La **varada** por acercamiento a un banco de arena o aguas someras no
cartografiadas con detalle: el aviso llega con minutos de antelación,
dando tiempo a reducir velocidad, virar o fondear antes de tocar fondo.

## Cómo ejecutarlo

```bash
g++ -std=c++17 -Wall -Wextra -o demo main.cpp && ./demo
g++ -std=c++17 -Wall -Wextra -o test test_aguas_someras.cpp && ./test
```

## Ejemplo (demo)

Buque de 6,5 m de calado acercándose a un banco; profundidad medida cada
minuto de 18,0 m a 7,2 m:

```
min  prof(m)  UKC(m)  tend(m/min)  min_a_critico  nivel
  0    18.00   11.50         0.00              -  SEGURO
  4    12.40    5.90        -1.39           3.53  PRECAUCION
  8     7.90    1.40        -1.28           0.31  PRECAUCION
  9     7.20    0.70        -1.23           0.00  CRITICO
```

## Archivos

- `aguas_someras.h` — lógica: UKC, tendencia y clasificación.
- `main.cpp` — demo ejecutable con datos de ejemplo.
- `test_aguas_someras.cpp` — pruebas automáticas (16 comprobaciones).

Proyecto educativo de prevención de accidentes; no sustituye la ecosonda
ni la cartografía oficial a bordo.
