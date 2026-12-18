# Monitor de estabilidad en aproximación

Proyecto diario de seguridad aérea (C++17, sin dependencias).

## Qué hace

Evalúa si una aproximación final está **estabilizada** al llegar a la
"puerta" de altura recomendada por IATA/FAA — **1 000 ft en condiciones
instrumentales (IMC)** y **500 ft en visuales (VMC)** — y, si no lo está,
recomienda **motor y al aire** (go-around) listando cada desviación:

- Senda de planeo y localizador dentro de ±1 punto.
- Velocidad entre **Vref** y **Vref + 20 kt**.
- Tasa de descenso no mayor de **1 000 ft/min**.
- Alabeo no mayor de **15°**.
- Tren abajo, flaps de aterrizaje y empuje estabilizado.

Por encima de la puerta no se juzga (aún hay tiempo de corregir). También
puede recorrer una secuencia de muestras —por ejemplo, de un registrador de
vuelo— y señalar la primera muestra inestable.

## Qué accidente ayuda a evitar

Las aproximaciones no estabilizadas son una de las causas principales de
**salidas de pista, aterrizajes duros y contactos con la cola**: llegar alto
y rápido deja energía excesiva que se traduce en flotación y frenada
insuficiente; llegar bajo y lento acerca al avión a la pérdida. Detectarlo
en la puerta, con un criterio objetivo, es lo que convierte un "creo que
llegamos" en un go-around a tiempo.

> Proyecto educativo: implementa criterios públicos de aproximación
> estabilizada, no es un sistema certificado de aviónica.

## Cómo ejecutarlo

```bash
g++ -std=c++17 -Wall -o demo main.cpp && ./demo
g++ -std=c++17 -Wall -o test_approach_monitor test_approach_monitor.cpp
./test_approach_monitor
```

## Ejemplo (salida de la demo)

```text
Aproximación normal en la puerta (1000 ft, IMC): ESTABILIZADA, continuar.
Alto, rápido y bajando fuerte (1000 ft, IMC): NO ESTABILIZADA -> MOTOR Y AL AIRE
  - Senda de planeo: alto (>1.000000 punto)
  - Velocidad mayor que Vref+20 (energía excesiva)
  - Tasa de descenso mayor de 1000 ft/min
  - Empuje no estabilizado
Sin tren ni flaps a 480 ft (VMC): NO ESTABILIZADA -> MOTOR Y AL AIRE
  - Tren de aterrizaje no desplegado
  - Flaps no están en posición de aterrizaje
Aún a 2500 ft (antes de la puerta): ESTABILIZADA, continuar.
```

## Archivos

- `approach_monitor.hpp` — lógica: muestra, límites, evaluación y escaneo
  de secuencias.
- `main.cpp` — demo con cuatro casos de ejemplo.
- `test_approach_monitor.cpp` — pruebas automáticas (límites exactos de
  velocidad, senda, descenso, alabeo, configuración y secuencias).
