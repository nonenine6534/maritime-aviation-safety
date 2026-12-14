# Alerta de incursión en pista

Detector de incursiones en pista (*runway incursion*) en JavaScript
(Node.js, sin dependencias): avisa cuando un avión o un vehículo está
en la pista sin autorización, o va a entrar en ella en los próximos
segundos mientras otro avión despega o aterriza.

## Qué hace

- Modela la pista como un rectángulo: `x` a lo largo del eje (0 a
  `lengthM`) e `y` como distancia lateral al eje central, en metros.
- Cada tráfico (avión o vehículo) aporta su posición, su velocidad
  (m/s) y la autorización de la torre: `none`, `cross` (cruzar),
  `lineup` (alinearse), `takeoff` (despegar) o `land` (aterrizar).
- Detecta tres situaciones:
  - **Ocupación sin autorización**: alguien dentro de la pista con
    autorización `none` (la incursión en sí) — alerta crítica.
  - **Ocupación múltiple**: más de un tráfico en pista a la vez;
    crítica si alguno está alineado, despegando o aterrizando.
  - **Entrada prevista**: alguien fuera de pista entrará en el
    rectángulo dentro del horizonte (30 s por defecto) si mantiene
    rumbo y velocidad. Sin autorización es crítica si la pista está
    en uso activo o la entrada es inminente (≤ 10 s); un cruce
    autorizado mientras otro despega/aterriza genera un aviso.
- Devuelve un estado global `ALERT` / `CAUTION` / `CLEAR` y la lista
  de alertas con su código, severidad, tráficos implicados y, cuando
  aplica, los segundos estimados hasta el conflicto.

## Qué accidente ayuda a evitar

La colisión en tierra entre un avión que despega o aterriza —a gran
velocidad y con poca capacidad de frenar o esquivar— y otro avión o
vehículo que cruza o entra en la pista por error. Detectar la entrada
*antes* de que ocurra da a la torre y a las tripulaciones los segundos
que hacen falta para ordenar «¡alto!» o una ida al aire. Es un modelo
educativo simplificado: no sustituye a los sistemas reales de
vigilancia de superficie (SMR/MLAT, RIMCAS) ni al criterio del
controlador.

## Cómo ejecutarlo

Requiere Node.js (cualquier versión moderna). Sin instalar nada:

```bash
node demo.js   # tres escenas: despegue normal, incursión y entrada prevista
node test.js   # pruebas automáticas (10 pruebas)
```

## Ejemplo

La demo plantea un vehículo que cruza sin autorización mientras un
avión aterriza, y otro avión en rodaje que entrará en la pista en
~10 s con un avión ya alineado:

```
Escena 2 — vehículo cruza sin autorización con avión aterrizando
  Estado: ALERT
  [CRITICAL] UNAUTHORIZED_OCCUPANCY: VEH-2 está en la pista 06 sin autorización.
  [CRITICAL] MULTIPLE_OCCUPANCY: Hay 2 tráficos en la pista 06 a la vez: CU789, VEH-2.

Escena 3 — entrada prevista sin autorización
  Estado: ALERT
  [CRITICAL] PREDICTED_ENTRY: CU654 entrará en la pista 06 en ~10 s sin autorización, con CU321 en uso activo.
```

## Archivos

- `incursion.js` — lógica: geometría de la pista, predicción de
  entrada y reglas de alerta.
- `demo.js` — ejemplo ejecutable con tres escenas y datos de prueba.
- `test.js` — pruebas automáticas con `assert` de Node.
