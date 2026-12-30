# Alarma de inundación de compartimentos con estimación de escora

Proyecto diario de seguridad marítima (C++17, sin dependencias).

## Qué hace

Simula una vía de agua en un compartimento del buque y estima:

- **Caudal de entrada** por la rotura con la fórmula del orificio
  `Q = Cd · A · sqrt(2·g·h)`, teniendo en cuenta que al subir el nivel
  interior la carga neta disminuye.
- **Nivel y porcentaje de llenado** de cada compartimento.
- **Escora estimada** por el momento del agua embarcada respecto a la
  línea de crujía y la altura metacéntrica GM:
  `tan(escora) = momento / (desplazamiento · GM)`.
- **Nivel de alarma** (NORMAL / AVISO / ALARMA / CRÍTICO) según el llenado
  y la escora; 7° se usa como umbral de alarma, en línea con el criterio
  clásico de escora de equilibrio tras avería.
- **Tiempo hasta el estado crítico** si no se achica ni se tapona la vía,
  para decidir la respuesta (achique, taponamiento, contra-inundación).

## Qué accidente ayuda a evitar

El hundimiento o vuelco por inundación progresiva tras una colisión o
varada: detectar pronto la entrada de agua, saber cuánto tiempo queda
antes de una escora peligrosa y actuar antes de perder el buque.

> Modelo simplificado de práctica/entrenamiento. No sustituye el cálculo
> de estabilidad tras avería aprobado ni el manual de carga del buque.

## Cómo ejecutarlo

```bash
g++ -std=c++17 -O2 -Wall -o demo main.cpp && ./demo
g++ -std=c++17 -O2 -Wall -o pruebas pruebas.cpp && ./pruebas
```

## Ejemplo (datos de prueba)

Vía de 0,05 m² a 4 m bajo el mar en un tanque lateral de estribor ya con
0,4 m de agua, en un buque de 12 000 t y GM = 1,4 m:

```
== Alarma de inundacion de compartimentos ==
Tanque lateral estribor    nivel 0.40 m ( 6.7%)  caudal 0.252 m3/s
Bodega 2                   nivel 0.00 m ( 0.0%)  caudal 0.000 m3/s
Sala de máquinas           nivel 0.10 m ( 1.4%)  caudal 0.000 m3/s
Escora estimada: 1.26 grados | Estado: NORMAL
Sin achique: estado CRITICO en 46 min (escora final 12.00 grados)
```

La salida exacta la imprime la demo al ejecutarla; las 8 pruebas de
`pruebas.cpp` cubren caudal, equilibrio de carga, signo de la escora,
umbrales de alarma y la simulación temporal.
