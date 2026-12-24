# Calculadora de carga y centrado de avión

Herramienta en **C++17** (sin dependencias) que comprueba, antes del
despegue, que un avión no supere sus pesos máximos y que su centro de
gravedad (CG) quede dentro de los límites delantero y trasero en tres
momentos del vuelo: sin combustible (ZFW), al despegue (TOW) y al
aterrizaje (LW), tras quemar el combustible previsto.

## Qué accidente ayuda a evitar

Un CG demasiado trasero vuelve el avión longitudinalmente inestable y
puede impedir recuperarlo de una pérdida; uno demasiado delantero exige
fuerzas excesivas en el mando de profundidad al rotar y aterrizar. El
sobrepeso alarga la carrera de despegue, reduce el régimen de ascenso y
puede dañar la estructura al aterrizar. Muchos accidentes de aviación
general nacen de despegar sobrecargado o mal centrado sin haber hecho
esta cuenta. La calculadora suma pesos y momentos (peso × brazo desde el
datum), obtiene el CG en metros y en % de la cuerda media (MAC), y
marca `NO DESPEGAR` con cada problema encontrado. También calcula
cuántos kilos habría que desplazar entre compartimentos para llevar el
CG justo hasta el límite.

> Herramienta educativa de prevención: los límites y brazos deben salir
> siempre del manual de vuelo (POH/AFM) del avión concreto. Los datos de
> la demo son de un avión ligero genérico de práctica.

## Cómo ejecutarlo

```bash
g++ -std=c++17 -Wall -Wextra -o demo main.cpp && ./demo
g++ -std=c++17 -Wall -Wextra -o test_carga_centrado test_carga_centrado.cpp
./test_carga_centrado   # 17 pruebas automáticas
```

## Ejemplo (salida de la demo)

```text
Caso 1: carga normal
  ZFW: 1050.0 kg (máx. 1080.0), CG 1.152 m (26.8 % MAC)
  TOW: 1170.0 kg (máx. 1180.0), CG 1.157 m (27.1 % MAC)
  LW : 1100.0 kg (máx. 1120.0), CG 1.154 m (26.9 % MAC)
  Resultado: CARGA SEGURA

Caso 2: sobrecarga trasera
  ZFW: 1170.0 kg (máx. 1080.0), CG 1.252 m (33.4 % MAC)
  TOW: 1290.0 kg (máx. 1180.0), CG 1.247 m (33.1 % MAC)
  LW : 1220.0 kg (máx. 1120.0), CG 1.250 m (33.3 % MAC)
  Resultado: NO DESPEGAR
    - ZFW supera el peso máximo: 1170.0 kg > 1080.0 kg
    - ZFW con CG demasiado trasero: 125.2 cm > 120.0 cm
    ...
```

## Uso como librería

```cpp
#include "carga_centrado.h"
using namespace carga;

Avion avion{750.0, 1.05,          // peso y brazo en vacío
            1080.0, 1180.0, 1120.0, // MZFW, MTOW, MLW
            0.95, 1.20,           // límites del CG
            0.75, 1.50};          // LEMAC y MAC

Resultado r = calcular(avion,
    {{"Piloto y copiloto", 160.0, 0.95},
     {"Pasajeros traseros", 120.0, 1.85},
     {"Equipaje", 20.0, 2.40}},
    120.0,   // combustible al despegue (kg)
    70.0,    // quemado previsto hasta aterrizar (kg)
    1.20);   // brazo de los tanques (m)

if (r.seguro()) { /* a volar */ }
```

## Archivos

- `carga_centrado.h` — lógica completa (solo encabezado).
- `main.cpp` — demo con un caso seguro y una sobrecarga trasera.
- `test_carga_centrado.cpp` — 17 pruebas automáticas.
