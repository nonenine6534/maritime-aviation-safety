#!/usr/bin/env python3
"""
Monitor de escora y balanceo con aviso de vuelco para buques.

Ayuda a prevenir el vuelco (zobozobra) y la inundación progresiva por
aberturas no estancas: a partir de la altura metacéntrica (GM), la manga,
la escora permanente, la amplitud de balanceo y el ángulo de inundación,
estima el periodo natural de balanceo, el margen angular que queda hasta
inundar y si el periodo de encuentro con las olas puede entrar en
resonancia con el balanceo del buque (balanceo sincrónico).

Modelos simplificados, de práctica (no sustituyen el libro de estabilidad
aprobado ni el criterio de estabilidad sin avería de la OMI):

- Periodo natural de balanceo: T = 2*pi*k / sqrt(g*GM), con radio de giro
  transversal k ≈ 0,35 * manga (valor típico para buques mercantes).
- Escora por un momento escorante M (viento, corrimiento de carga,
  pasajeros a una banda): tan(theta) = M / (desplazamiento * GM),
  válido para ángulos pequeños.
- GM mínimo de referencia: 0,15 m (criterio general del Código de
  Estabilidad sin Avería de la OMI, IS Code 2008).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

GRAVEDAD = 9.81  # m/s^2
GM_MINIMO_OMI = 0.15  # m, IS Code 2008 (criterio general)


@dataclass
class Buque:
    """Datos de estabilidad transversal del buque en su condición actual."""

    nombre: str
    manga_m: float  # manga (ancho) en metros
    gm_m: float  # altura metacéntrica corregida por superficie libre, en metros
    angulo_inundacion_deg: float  # ángulo al que se inunda la primera abertura no estanca
    escora_permanente_deg: float = 0.0  # escora (list) a una banda, en grados
    amplitud_balanceo_deg: float = 0.0  # amplitud observada del balanceo, en grados
    desplazamiento_t: float = 0.0  # desplazamiento en toneladas (para momentos)

    def __post_init__(self) -> None:
        if self.manga_m <= 0:
            raise ValueError("La manga debe ser positiva.")
        if self.angulo_inundacion_deg <= 0:
            raise ValueError("El ángulo de inundación debe ser positivo.")
        if self.amplitud_balanceo_deg < 0:
            raise ValueError("La amplitud de balanceo no puede ser negativa.")


@dataclass
class Informe:
    buque: str
    periodo_natural_s: float | None
    escora_maxima_deg: float
    margen_inundacion_deg: float
    nivel: str  # OK / PRECAUCION / PELIGRO / CRITICO
    avisos: list[str] = field(default_factory=list)


def periodo_natural_balanceo(manga_m: float, gm_m: float) -> float | None:
    """Periodo natural de balanceo en segundos; None si GM <= 0 (inestable)."""
    if gm_m <= 0:
        return None
    radio_giro = 0.35 * manga_m
    return 2 * math.pi * radio_giro / math.sqrt(GRAVEDAD * gm_m)


def escora_por_momento(momento_t_m: float, desplazamiento_t: float, gm_m: float) -> float:
    """
    Escora en grados producida por un momento escorante (t·m).

    tan(theta) = M / (Δ · GM). Con GM <= 0 el buque no tiene par adrizante
    inicial: se devuelve 90° como señal de vuelco.
    """
    if desplazamiento_t <= 0:
        raise ValueError("El desplazamiento debe ser positivo.")
    if gm_m <= 0:
        return 90.0
    return math.degrees(math.atan(momento_t_m / (desplazamiento_t * gm_m)))


def riesgo_resonancia(periodo_natural_s: float, periodo_encuentro_olas_s: float) -> str:
    """
    Compara el periodo de encuentro con las olas con el periodo natural.

    Si coinciden (ratio entre 0,8 y 1,25) el balanceo se amplifica mucho:
    es el balanceo sincrónico, causa clásica de corrimiento de carga.
    """
    if periodo_natural_s <= 0 or periodo_encuentro_olas_s <= 0:
        raise ValueError("Los periodos deben ser positivos.")
    ratio = periodo_encuentro_olas_s / periodo_natural_s
    if 0.8 <= ratio <= 1.25:
        return "ALTO"
    if 0.65 <= ratio <= 1.5:
        return "MEDIO"
    return "BAJO"


def evaluar(buque: Buque, periodo_encuentro_olas_s: float | None = None) -> Informe:
    """Evalúa la condición de escora/balanceo y devuelve nivel y avisos."""
    avisos: list[str] = []
    periodo = periodo_natural_balanceo(buque.manga_m, buque.gm_m)
    escora_maxima = abs(buque.escora_permanente_deg) + buque.amplitud_balanceo_deg
    margen = buque.angulo_inundacion_deg - escora_maxima

    if buque.gm_m <= 0:
        avisos.append(
            "GM nulo o negativo: el buque no tiene estabilidad inicial; "
            "vuelco inminente. Lastre bajo y bajar el centro de gravedad ya."
        )
        return Informe(buque.nombre, None, escora_maxima, margen, "CRITICO", avisos)

    if buque.gm_m < GM_MINIMO_OMI:
        avisos.append(
            f"GM = {buque.gm_m:.2f} m, por debajo del mínimo de referencia "
            f"OMI ({GM_MINIMO_OMI:.2f} m): buque 'blando', balanceo lento y amplio."
        )

    if periodo is not None and periodo < 8:
        avisos.append(
            f"Periodo de balanceo muy corto ({periodo:.1f} s): buque 'duro' "
            "(GM grande); aceleraciones transversales altas, riesgo de "
            "corrimiento de carga y daños a la tripulación."
        )

    if margen <= 0:
        avisos.append(
            f"La escora máxima ({escora_maxima:.1f}°) alcanza o supera el "
            f"ángulo de inundación ({buque.angulo_inundacion_deg:.1f}°): "
            "entrada de agua por aberturas no estancas."
        )
    elif margen < 5:
        avisos.append(
            f"Margen hasta inundación de solo {margen:.1f}°: una ola mayor "
            "o un corrimiento de carga puede inundar el buque."
        )
    elif margen < 10:
        avisos.append(f"Margen hasta inundación reducido: {margen:.1f}°.")

    if abs(buque.escora_permanente_deg) >= 5:
        avisos.append(
            f"Escora permanente de {buque.escora_permanente_deg:.1f}°: "
            "investigar causa (carga, tanques, vía de agua) y corregirla."
        )

    if periodo_encuentro_olas_s is not None and periodo is not None:
        riesgo = riesgo_resonancia(periodo, periodo_encuentro_olas_s)
        if riesgo == "ALTO":
            avisos.append(
                f"Periodo de encuentro con las olas ({periodo_encuentro_olas_s:.1f} s) "
                f"casi igual al periodo natural ({periodo:.1f} s): riesgo de "
                "balanceo sincrónico. Cambiar rumbo y/o velocidad."
            )
        elif riesgo == "MEDIO":
            avisos.append(
                "Periodo de encuentro próximo al natural: vigilar el "
                "crecimiento de la amplitud de balanceo."
            )

    if margen <= 0 or buque.gm_m < GM_MINIMO_OMI:
        nivel = "PELIGRO" if margen > -5 else "CRITICO"
    elif margen < 5 or any("sincrónico" in a for a in avisos):
        nivel = "PELIGRO"
    elif avisos:
        nivel = "PRECAUCION"
    else:
        nivel = "OK"

    return Informe(buque.nombre, periodo, escora_maxima, margen, nivel, avisos)


def demo() -> None:
    casos = [
        (
            Buque("Portacontenedores en servicio", manga_m=32.0, gm_m=1.6,
                  angulo_inundacion_deg=40.0, escora_permanente_deg=1.0,
                  amplitud_balanceo_deg=6.0, desplazamiento_t=45000),
            11.0,
        ),
        (
            Buque("Granelero con GM bajo tras descargar", manga_m=32.0, gm_m=0.12,
                  angulo_inundacion_deg=35.0, escora_permanente_deg=3.0,
                  amplitud_balanceo_deg=14.0, desplazamiento_t=30000),
            19.0,
        ),
        (
            Buque("Ferry con escora por corrimiento de vehículos", manga_m=24.0,
                  gm_m=1.1, angulo_inundacion_deg=28.0,
                  escora_permanente_deg=9.0, amplitud_balanceo_deg=16.0,
                  desplazamiento_t=12000),
            9.0,
        ),
        (
            Buque("Buque duro, GM excesivo", manga_m=20.0, gm_m=3.8,
                  angulo_inundacion_deg=45.0, escora_permanente_deg=0.0,
                  amplitud_balanceo_deg=4.0, desplazamiento_t=9000),
            7.0,
        ),
    ]
    for buque, olas in casos:
        inf = evaluar(buque, periodo_encuentro_olas_s=olas)
        periodo = f"{inf.periodo_natural_s:.1f} s" if inf.periodo_natural_s else "—"
        print(f"\n{inf.buque}")
        print(f"  Periodo natural de balanceo : {periodo}")
        print(f"  Escora máxima estimada      : {inf.escora_maxima_deg:.1f}°")
        print(f"  Margen hasta inundación     : {inf.margen_inundacion_deg:.1f}°")
        print(f"  Nivel                       : {inf.nivel}")
        for aviso in inf.avisos:
            print(f"  ! {aviso}")

    # Ejemplo extra: escora por viento/corrimiento de carga.
    escora = escora_por_momento(momento_t_m=6000, desplazamiento_t=30000, gm_m=0.5)
    print(f"\nMomento escorante de 6000 t·m con GM=0,5 m -> escora de {escora:.1f}°")


if __name__ == "__main__":
    demo()
