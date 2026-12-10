# Monitor de envolvente de vuelo

Comprueba en cada instante si un avión se mantiene dentro de su **envolvente
de vuelo** segura — velocidad, ángulo de ataque, factor de carga, altitud y
Mach — y avisa con dos niveles: 🟡 PRECAUCIÓN al acercarse a un límite y
🔴 PELIGRO al superarlo.

## Qué accidente ayuda a evitar

La **pérdida de sustentación** (stall), causa clásica de accidentes,
sobre todo en virajes a baja altura: en un viraje cerrado la velocidad de
pérdida sube con la raíz cuadrada del factor de carga, así que un avión puede
entrar en pérdida «acelerada» a una velocidad que en vuelo recto sería segura.
También vigila el exceso de velocidad (daño estructural), la sobrecarga en g
y el techo de servicio. Es la misma idea de los sistemas reales de protección
de envolvente (*flight envelope protection*).

## Cómo funciona

La velocidad de pérdida no es un número fijo: se ajusta según el peso, la
configuración de flaps y el factor de carga actual:

```
Vs_ajustada = Vs · √(peso / peso_referencia) · factor_flaps · √g
```

| Comprobación | 🟡 PRECAUCIÓN | 🔴 PELIGRO |
|---|---|---|
| Velocidad baja | < 1,3 · Vs | < 1,1 · Vs (pérdida si < Vs) |
| Velocidad alta | > Vno | > Vne |
| Ángulo de ataque | a menos de 2° del crítico | ≥ ángulo crítico |
| Factor de carga | > 85 % del máximo | fuera de [g_min, g_max] |
| Altitud | > 95 % del techo | > techo de servicio |
| Mach (opcional) | > 95 % del máximo | > Mach máximo |

Los límites vienen con valores de ejemplo de un avión ligero genérico y se
pueden cambiar creando un `Envolvente(...)` con los datos de otro avión.

## Cómo ejecutarlo

Requiere Python 3.8 o superior, sin dependencias externas.

```bash
python3 demo.py                    # demo con cinco escenarios
python3 test_envolvente_vuelo.py   # 8 pruebas automáticas
```

## Ejemplo

```python
from envolvente_vuelo import Envolvente, EstadoVuelo, evaluar

avion = Envolvente()  # avión ligero genérico
# Viraje cerrado a 70 kt y 2 g: la Vs sube de 55 a 78 kt -> pérdida.
informe = evaluar(avion, EstadoVuelo(70, 3000, 14.5, factor_carga_g=2.0))
print(informe.nivel, informe.resumen)
```

Salida de la demo:

```
[SEGURO    ] Crucero tranquilo: Dentro de la envolvente: vuelo seguro.
[SEGURO    ] Aproximación lenta: Dentro de la envolvente: vuelo seguro.
[PELIGRO   ] Viraje cerrado a baja velocidad: ¡PÉRDIDA! 70 kt por debajo de la Vs de 78 kt: bajar el morro y dar potencia. | Ángulo de ataque alto: 14.5°.
[PELIGRO   ] Descenso demasiado rápido: ¡Vne superada! 170 kt > 163 kt: reducir potencia y nivelar con suavidad.
[PRECAUCION] Subiendo cerca del techo: Cerca del techo de servicio: 13800 ft.
```

## Archivos

- `envolvente_vuelo.py` — límites, estado de vuelo y evaluación con alertas.
- `demo.py` — demo ejecutable con cinco escenarios.
- `test_envolvente_vuelo.py` — 8 pruebas automáticas (crucero seguro,
  pérdida, flaps, pérdida acelerada en viraje, Vne, Vno, sobrecarga g,
  techo y Mach).
