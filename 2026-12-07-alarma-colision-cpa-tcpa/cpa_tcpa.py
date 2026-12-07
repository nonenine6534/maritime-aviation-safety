"""
Alarma de colisión CPA / TCPA para barcos.

Calcula, para cada buque objetivo respecto al buque propio, la distancia
mínima de aproximación (CPA, Closest Point of Approach) y el tiempo que
falta para alcanzarla (TCPA, Time to Closest Point of Approach), y emite
una alarma cuando el encuentro es peligroso.

Accidente que ayuda a evitar: colisiones entre buques por no detectar a
tiempo un rumbo de aproximación (una de las causas más frecuentes de
accidentes marítimos; las reglas COLREGs exigen vigilar y actuar con
antelación).

Modelo (plano local, millas náuticas y nudos):
  - Cada buque se describe por su posición (x, y) en millas náuticas
    respecto a un origen arbitrario y su velocidad (vx, vy) en nudos.
  - La posición relativa evoluciona como r(t) = r0 + v_rel * t.
  - El instante de máxima aproximación es t* = -(r0 . v_rel) / |v_rel|^2
    (si los buques se alejan, t* < 0 y el CPA ya pasó).
  - CPA = |r(t*)| y TCPA = t*.

Niveles de alarma (valores por defecto, ajustables):
  - PELIGRO:  CPA < 0.5 mn y TCPA < 15 min  -> actuar ya (maniobra).
  - PRECAUCIÓN: CPA < 1.0 mn y TCPA < 30 min -> vigilar y preparar maniobra.
  - SEGURO: en cualquier otro caso.

Uso:
    python3 demo.py            # demo con datos de ejemplo
    python3 test_cpa_tcpa.py   # pruebas automáticas
"""

import math
from dataclasses import dataclass


@dataclass
class Buque:
    """Un buque: posición en millas náuticas y velocidad en nudos."""
    nombre: str
    x: float      # millas náuticas (este)
    y: float      # millas náuticas (norte)
    vx: float     # nudos (componente este)
    vy: float     # nudos (componente norte)

    @classmethod
    def desde_rumbo(cls, nombre, x, y, velocidad_nudos, rumbo_grados):
        """Crea un buque a partir de velocidad y rumbo (0° = norte, 90° = este)."""
        rumbo = math.radians(rumbo_grados)
        return cls(nombre, x, y,
                   velocidad_nudos * math.sin(rumbo),
                   velocidad_nudos * math.cos(rumbo))


@dataclass
class Encuentro:
    """Resultado del análisis de un encuentro con un buque objetivo."""
    objetivo: str
    cpa_mn: float        # distancia mínima de aproximación, en millas náuticas
    tcpa_min: float      # tiempo hasta el CPA, en minutos (negativo = ya pasó)
    distancia_mn: float  # distancia actual, en millas náuticas
    nivel: str           # "PELIGRO", "PRECAUCIÓN" o "SEGURO"
    mensaje: str


def analizar_encuentro(propio, objetivo,
                       cpa_peligro=0.5, tcpa_peligro=15.0,
                       cpa_precaucion=1.0, tcpa_precaucion=30.0):
    """Calcula CPA/TCPA entre el buque propio y un objetivo y clasifica el riesgo."""
    # Posición y velocidad relativas (objetivo visto desde el buque propio).
    rx, ry = objetivo.x - propio.x, objetivo.y - propio.y
    vx, vy = objetivo.vx - propio.vx, objetivo.vy - propio.vy

    distancia = math.hypot(rx, ry)
    velocidad_relativa = math.hypot(vx, vy)

    if velocidad_relativa < 1e-9:
        # Rumbos y velocidades iguales: la distancia no cambia nunca.
        tcpa_horas = 0.0
        cpa = distancia
    else:
        tcpa_horas = -(rx * vx + ry * vy) / (velocidad_relativa ** 2)
        if tcpa_horas < 0:
            # Los buques se alejan: el CPA ya ocurrió en el pasado.
            cpa = distancia
        else:
            cx, cy = rx + vx * tcpa_horas, ry + vy * tcpa_horas
            cpa = math.hypot(cx, cy)

    tcpa_min = tcpa_horas * 60

    if tcpa_min >= 0 and cpa < cpa_peligro and tcpa_min < tcpa_peligro:
        nivel = "PELIGRO"
        mensaje = (f"¡Maniobra inmediata! {objetivo.nombre} pasará a "
                   f"{cpa:.2f} mn en {tcpa_min:.1f} min.")
    elif tcpa_min >= 0 and cpa < cpa_precaucion and tcpa_min < tcpa_precaucion:
        nivel = "PRECAUCIÓN"
        mensaje = (f"Vigilar a {objetivo.nombre}: CPA de {cpa:.2f} mn "
                   f"en {tcpa_min:.1f} min.")
    else:
        nivel = "SEGURO"
        mensaje = (f"{objetivo.nombre} no presenta riesgo "
                   f"(CPA {cpa:.2f} mn, TCPA {tcpa_min:.1f} min).")

    return Encuentro(objetivo.nombre, cpa, tcpa_min, distancia, nivel, mensaje)


def analizar_trafico(propio, objetivos, **kwargs):
    """Analiza todos los objetivos y devuelve los encuentros ordenados por TCPA."""
    encuentros = [analizar_encuentro(propio, o, **kwargs) for o in objetivos]
    return sorted(encuentros, key=lambda e: e.tcpa_min)
