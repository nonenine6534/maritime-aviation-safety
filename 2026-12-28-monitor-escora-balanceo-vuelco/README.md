# Monitor de escora y balanceo con aviso de vuelco

Proyecto diario de seguridad marítima (2026-12-28), en Python sin dependencias.

## Qué hace

Evalúa la estabilidad transversal de un buque en su condición actual y avisa
antes de que la escora se convierta en vuelco:

- **Periodo natural de balanceo** estimado desde la manga y la altura
  metacéntrica (GM): `T = 2π·k / √(g·GM)`, con radio de giro `k ≈ 0,35·manga`.
- **Margen hasta el ángulo de inundación**: cuánto le falta a la escora máxima
  (escora permanente + amplitud de balanceo) para que el agua entre por
  aberturas no estancas.
- **GM por debajo del mínimo de referencia OMI** (0,15 m, IS Code 2008):
  buque «blando», balanceo lento y amplio.
- **Buque «duro»** (GM excesivo, periodo muy corto): aceleraciones
  transversales altas que corren la carga y lesionan a la tripulación.
- **Balanceo sincrónico**: si el periodo de encuentro con las olas se acerca
  al periodo natural, el balanceo se amplifica; el aviso sugiere cambiar
  rumbo y/o velocidad.
- **Escora por momento escorante** (viento, corrimiento de carga, pasajeros a
  una banda): `tan θ = M / (Δ·GM)`.

Cada evaluación devuelve un nivel (`OK`, `PRECAUCION`, `PELIGRO`, `CRITICO`)
con los avisos que lo justifican.

## Qué accidente ayuda a evitar

El vuelco por pérdida de estabilidad: GM insuficiente tras descargar o por
superficies libres, inundación progresiva al superar el ángulo de inundación
con escora permanente, y el corrimiento de carga por balanceo sincrónico o
por aceleraciones de un buque demasiado «duro». Detectar el margen que queda
—y no solo el ángulo actual— da tiempo a lastrar, corregir la escora o
cambiar de rumbo antes de que sea tarde.

## Cómo ejecutarlo

```bash
python3 monitor_escora.py          # demo con 4 casos de ejemplo
python3 -m unittest -v             # 14 pruebas automáticas
```

## Ejemplo

```
Ferry con escora por corrimiento de vehículos
  Periodo natural de balanceo : 16.1 s
  Escora máxima estimada      : 25.0°
  Margen hasta inundación     : 3.0°
  Nivel                       : PELIGRO
  ! Margen hasta inundación de solo 3.0°: una ola mayor o un corrimiento
    de carga puede inundar el buque.
  ! Escora permanente de 9.0°: investigar causa (carga, tanques, vía de
    agua) y corregirla.
```

## Uso como librería

```python
from monitor_escora import Buque, evaluar, escora_por_momento

buque = Buque("Mi buque", manga_m=32.0, gm_m=1.6, angulo_inundacion_deg=40.0,
              escora_permanente_deg=1.0, amplitud_balanceo_deg=6.0)
informe = evaluar(buque, periodo_encuentro_olas_s=11.0)
print(informe.nivel, informe.margen_inundacion_deg)
```

> Modelos simplificados de práctica: no sustituyen el libro de estabilidad
> aprobado del buque ni el criterio de estabilidad sin avería de la OMI.
