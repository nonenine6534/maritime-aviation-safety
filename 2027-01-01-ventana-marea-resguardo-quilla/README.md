# Calculadora de ventana de marea y resguardo bajo quilla (UKC)

**Lenguaje:** Python 3 (solo biblioteca estándar)

## Qué hace

Calcula a qué horas del día un buque puede entrar o salir de puerto sin
tocar fondo. A partir de la tabla de mareas del día (pleamares y
bajamares), la sonda cartografiada del canal y el calado del buque,
obtiene el **resguardo bajo quilla** (Under Keel Clearance, UKC) hora a
hora y devuelve las **ventanas seguras** de entrada/salida:

```
UKC = sonda cartografiada + altura de marea − calado − squat − margen
```

- La marea entre pleamar y bajamar se interpola con una curva coseno
  (modelo semidiurno simplificado).
- El **squat** (asiento dinámico: el buque se hunde extra al avanzar en
  aguas someras) se estima con la fórmula simplificada de Barrass,
  duplicada en canal confinado. Crece con el cuadrado de la velocidad,
  así que el programa también muestra cuánto se ensancha la ventana si
  el buque reduce velocidad en el canal.

## Qué accidente ayuda a evitar

La **varada** por entrada a puerto con marea insuficiente: un buque
cargado cuyo calado supera la sonda del canal solo puede pasar cerca de
la pleamar, y si además entra rápido, el squat le roba el resguardo que
quedaba. Planificar la ventana de marea (tidal window) es práctica
obligada en puertos con canales someros; esta calculadora la hace
explícita y comprobable antes de zarpar.

## Cómo ejecutarlo

```bash
python3 ventana_marea_ukc.py     # demo con datos de ejemplo
python3 -m unittest -v           # 10 pruebas automáticas
```

## Ejemplo (salida de la demo)

Granelero de 11,8 m de calado, canal de 11 m de sonda, 6 nudos:

```
Ventanas seguras de entrada/salida (UKC >= 0, margen 0.5 m):
  04:50 - 07:30
  16:45 - 20:15

Reducir la velocidad baja el squat y ensancha la ventana:
  a 4 nudos: 03:55 - 08:25
  a 4 nudos: 16:05 - 20:55
```

## Archivos

- `ventana_marea_ukc.py` — interpolación de marea, squat, UKC, ventanas
  seguras y demo ejecutable.
- `test_ventana_marea_ukc.py` — 10 pruebas (extremos de marea, squat
  cuadrático, canal confinado, ventanas alrededor de las pleamares,
  efecto de la velocidad, caso sin ventana).

> Proyecto de práctica de seguridad marítima. Para navegar se usa la
> tabla oficial de mareas del puerto y el cálculo de UKC de la compañía,
> no este modelo simplificado.
