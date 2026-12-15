# Monitor de esfuerzo del casco

Proyecto de seguridad marítima en **C++** que convierte las lecturas de dos
galgas extensométricas (cubierta y quilla) en esfuerzos longitudinales del
casco, detecta si el buque está en **quebranto** (*hogging*) o **arrufo**
(*sagging*) y avisa cuando el esfuerzo se acerca al límite elástico del
acero, con recomendación de reducir velocidad o cambiar el rumbo respecto
a la ola.

## Qué accidente ayuda a evitar

En temporal, las olas flexionan el casco como una viga: si una cresta levanta
el centro del buque, la cubierta trabaja en tracción y la quilla en
compresión (quebranto); si el centro queda en el seno de la ola ocurre lo
contrario (arrufo). Si esa flexión supera la resistencia del acero, el casco
puede agrietarse o partirse en dos, como ha ocurrido con graneleros en mal
tiempo. Los sistemas de monitorización de esfuerzo del casco (*hull stress
monitoring*) existen justo para que el capitán vea el esfuerzo real y reduzca
velocidad o cambie de rumbo antes de llegar al límite.

> Modelo educativo simplificado (ley de Hooke y umbrales de ejemplo). No
> usar para operaciones reales: mandan el manual de carga y la sociedad de
> clasificación del buque.

## Cómo funciona

- Esfuerzo = E × deformación, con E = 200 GPa para el acero:
  **1000 microdeformaciones = 200 MPa**.
- Signo de la flexión `(cubierta − quilla) / 2`: positivo = quebranto,
  negativo = arrufo.
- Niveles según el porcentaje del límite elástico (355 MPa para acero
  AH36, ajustable):

| Nivel | Esfuerzo máximo | Acción sugerida |
|---|---|---|
| NORMAL | < 50 % | seguir registrando |
| VIGILANCIA | 50–70 % | vigilar la tendencia, revisar la estiba |
| ALERTA | 70–85 % | reducir velocidad y/o cambiar rumbo |
| PELIGRO | ≥ 85 % | reducir ya, cambiar rumbo, avisar a la compañía |

- Con una serie de lecturas (una por minuto) calcula además la tendencia en
  MPa/min y estima en cuántos minutos se alcanzaría el umbral de alerta si
  el esfuerzo sigue subiendo.

## Cómo ejecutarlo

```bash
g++ -std=c++17 -Wall -o casco main.cpp
./casco                    # demo con datos de ejemplo
./casco --test             # 14 pruebas automáticas
./casco 1450 -1320         # caso concreto: microdeformaciones cubierta y quilla
./casco -1050 980 235      # con otro límite elástico (acero de 235 MPa)
```

El programa devuelve código de salida `0` en NORMAL/VIGILANCIA, `2` en
ALERTA y `3` en PELIGRO, para poder usarlo en scripts de alarma.

## Ejemplo

```text
$ ./casco
=== Monitor de esfuerzo del casco (demo) ===
Acero AH36, limite elastico 355 MPa. Lecturas en microdeformaciones.

Puerto, cargado    : cubierta 50 MPa, quilla -36 MPa | quebranto (hogging) | maximo 50 MPa (14% del limite elastico) | NORMAL -> sin accion; seguir registrando
Mar moderada       : cubierta 124 MPa, quilla -108 MPa | quebranto (hogging) | maximo 124 MPa (35% del limite elastico) | NORMAL -> sin accion; seguir registrando
Temporal, arrufo   : cubierta -210 MPa, quilla 196 MPa | arrufo (sagging) | maximo 210 MPa (59% del limite elastico) | VIGILANCIA -> vigilar la tendencia y revisar la estiba
Temporal, quebranto: cubierta 290 MPa, quilla -264 MPa | quebranto (hogging) | maximo 290 MPa (82% del limite elastico) | ALERTA -> reducir velocidad y/o cambiar rumbo respecto a la ola
Golpe de mar       : cubierta 324 MPa, quilla -300 MPa | quebranto (hogging) | maximo 324 MPa (91% del limite elastico) | PELIGRO -> reducir velocidad ya, cambiar rumbo y avisar a la compania

Tendencia (6 min): +16 MPa/min; al ritmo actual se alcanza el umbral de alerta en ~4 min si no se reduce velocidad.
```

## Archivos

- `main.cpp` — conversión galga → esfuerzo, clasificación
  quebranto/arrufo, niveles de alarma, tendencia y pruebas (`--test`).
