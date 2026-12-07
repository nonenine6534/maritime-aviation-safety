# Alarma de colisión CPA / TCPA para barcos

Calcula la distancia mínima de aproximación (**CPA**) y el tiempo que falta
para alcanzarla (**TCPA**) entre el buque propio y cada buque objetivo, y
emite una alarma cuando el encuentro es peligroso.

## Qué accidente ayuda a evitar

Las colisiones entre buques por no detectar a tiempo un rumbo de
aproximación. Las reglas COLREGs exigen vigilar el tráfico y maniobrar con
antelación; esta herramienta avisa antes de que sea tarde.

## Cómo funciona

Cada buque se describe por su posición (millas náuticas) y su velocidad
(nudos). A partir de la posición y velocidad relativas se calcula el instante
de máxima aproximación:

- `TCPA = -(r0 · v_rel) / |v_rel|²`
- `CPA = |r0 + v_rel · TCPA|`

Niveles de alarma (ajustables):

| Nivel | Condición |
|---|---|
| 🔴 PELIGRO | CPA < 0,5 mn y TCPA < 15 min → maniobra inmediata |
| 🟡 PRECAUCIÓN | CPA < 1,0 mn y TCPA < 30 min → vigilar y preparar maniobra |
| 🟢 SEGURO | en cualquier otro caso |

## Cómo ejecutarlo

Requiere Python 3.8 o superior, sin dependencias externas.

```bash
python3 demo.py            # demo con datos de ejemplo
python3 test_cpa_tcpa.py   # pruebas automáticas
```

## Ejemplo

```python
from cpa_tcpa import Buque, analizar_trafico

propio = Buque.desde_rumbo("Habana", 0.0, 0.0, 12, 0)      # rumbo norte, 12 nudos
objetivo = Buque.desde_rumbo("Caribe Star", 0.0, 5.0, 12, 180)  # viene de frente

encuentro = analizar_trafico(propio, [objetivo])[0]
print(encuentro.nivel, encuentro.mensaje)
# PELIGRO ¡Maniobra inmediata! Caribe Star pasará a 0.00 mn en 12.5 min.
```

Salida de la demo:

```
[SEGURO    ] Viento Norte no presenta riesgo (CPA 8.54 mn, TCPA -120.0 min).
[PRECAUCIÓN] Vigilar a Caribe Star: CPA de 0.00 mn en 25.0 min.
[SEGURO    ] Mar Azul no presenta riesgo (CPA 2.05 mn, TCPA 26.6 min).
```

## Archivos

- `cpa_tcpa.py` — cálculo de CPA/TCPA y clasificación del riesgo.
- `demo.py` — demo ejecutable con tres buques de ejemplo.
- `test_cpa_tcpa.py` — 5 pruebas automáticas (colisión frontal, buques que
  se alejan, velocidad relativa cero, precaución y umbrales personalizados).
