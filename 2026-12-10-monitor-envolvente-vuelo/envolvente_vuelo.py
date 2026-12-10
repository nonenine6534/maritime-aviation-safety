"""
Monitor de envolvente de vuelo.

Comprueba en cada instante si un avión se mantiene dentro de su envolvente
de vuelo segura: velocidad (pérdida y exceso), ángulo de ataque, factor de
carga (g), altitud y número Mach. Si algún parámetro se acerca a su límite
emite una precaución; si lo supera, una alerta de peligro.

La idea es la misma que la de los sistemas reales de protección de envolvente
(flight envelope protection): avisar antes de que la pérdida, el exceso de
velocidad o la sobrecarga estructural se conviertan en un accidente.

Sin dependencias externas. Requiere Python 3.8 o superior.
"""

from dataclasses import dataclass, field
from enum import IntEnum
from math import sqrt
from typing import List, Optional


class Nivel(IntEnum):
    SEGURO = 0
    PRECAUCION = 1
    PELIGRO = 2


# La configuración de flaps reduce la velocidad de pérdida: con flaps el ala
# genera más sustentación a baja velocidad.
FACTOR_FLAPS = {
    "limpia": 1.00,
    "despegue": 0.90,
    "aterrizaje": 0.82,
}


@dataclass
class Envolvente:
    """Límites de un avión concreto (valores de ejemplo, ajustables)."""

    velocidad_perdida_kt: float = 55.0   # Vs en configuración limpia, peso de referencia
    peso_referencia_kg: float = 1100.0
    velocidad_no_exceder_kt: float = 163.0  # Vne
    velocidad_crucero_max_kt: float = 129.0  # Vno: por encima, solo aire en calma
    techo_servicio_ft: float = 14000.0
    aoa_critico_deg: float = 16.0        # ángulo de ataque de pérdida
    g_min: float = -1.5
    g_max: float = 3.8
    mach_max: Optional[float] = None     # None = no aplica (avión ligero)


@dataclass
class EstadoVuelo:
    """Lectura instantánea de los instrumentos."""

    velocidad_indicada_kt: float
    altitud_ft: float
    angulo_ataque_deg: float
    factor_carga_g: float = 1.0
    peso_kg: float = 1100.0
    configuracion: str = "limpia"        # limpia | despegue | aterrizaje
    mach: Optional[float] = None


@dataclass
class Alerta:
    nivel: Nivel
    codigo: str
    mensaje: str


@dataclass
class Informe:
    nivel: Nivel
    velocidad_perdida_ajustada_kt: float
    alertas: List[Alerta] = field(default_factory=list)

    @property
    def resumen(self) -> str:
        if not self.alertas:
            return "Dentro de la envolvente: vuelo seguro."
        return " | ".join(a.mensaje for a in self.alertas)


def velocidad_perdida_ajustada(envolvente: Envolvente, estado: EstadoVuelo) -> float:
    """
    Vs real en las condiciones actuales.

    - Más peso -> más velocidad de pérdida (raíz cuadrada del peso).
    - Flaps -> menos velocidad de pérdida.
    - Factor de carga g -> pérdida acelerada: Vs crece con sqrt(g), por eso
      en un viraje cerrado se puede entrar en pérdida a mucha más velocidad.
    """
    if estado.configuracion not in FACTOR_FLAPS:
        raise ValueError(f"Configuración desconocida: {estado.configuracion!r}")
    factor_peso = sqrt(estado.peso_kg / envolvente.peso_referencia_kg)
    factor_g = sqrt(max(estado.factor_carga_g, 0.0))
    return (
        envolvente.velocidad_perdida_kt
        * factor_peso
        * FACTOR_FLAPS[estado.configuracion]
        * factor_g
    )


def evaluar(envolvente: Envolvente, estado: EstadoVuelo) -> Informe:
    """Evalúa un estado de vuelo y devuelve el informe con sus alertas."""
    alertas: List[Alerta] = []
    vs = velocidad_perdida_ajustada(envolvente, estado)
    v = estado.velocidad_indicada_kt

    # --- Velocidad baja: riesgo de pérdida ---
    if v < vs:
        alertas.append(Alerta(Nivel.PELIGRO, "PERDIDA",
                              f"¡PÉRDIDA! {v:.0f} kt por debajo de la Vs de {vs:.0f} kt: bajar el morro y dar potencia."))
    elif v < 1.1 * vs:
        alertas.append(Alerta(Nivel.PELIGRO, "CERCA_PERDIDA",
                              f"Muy cerca de la pérdida: {v:.0f} kt frente a Vs {vs:.0f} kt."))
    elif v < 1.3 * vs:
        alertas.append(Alerta(Nivel.PRECAUCION, "MARGEN_PERDIDA_BAJO",
                              f"Margen de pérdida bajo: {v:.0f} kt (Vs {vs:.0f} kt, mínimo recomendado {1.3 * vs:.0f} kt)."))

    # --- Velocidad alta: riesgo estructural ---
    if v > envolvente.velocidad_no_exceder_kt:
        alertas.append(Alerta(Nivel.PELIGRO, "EXCESO_VELOCIDAD",
                              f"¡Vne superada! {v:.0f} kt > {envolvente.velocidad_no_exceder_kt:.0f} kt: reducir potencia y nivelar con suavidad."))
    elif v > envolvente.velocidad_crucero_max_kt:
        alertas.append(Alerta(Nivel.PRECAUCION, "SOBRE_VNO",
                              f"Sobre Vno ({v:.0f} kt > {envolvente.velocidad_crucero_max_kt:.0f} kt): solo en aire en calma."))

    # --- Ángulo de ataque ---
    if estado.angulo_ataque_deg >= envolvente.aoa_critico_deg:
        alertas.append(Alerta(Nivel.PELIGRO, "AOA_CRITICO",
                              f"Ángulo de ataque crítico: {estado.angulo_ataque_deg:.1f}° ≥ {envolvente.aoa_critico_deg:.0f}°."))
    elif estado.angulo_ataque_deg >= envolvente.aoa_critico_deg - 2.0:
        alertas.append(Alerta(Nivel.PRECAUCION, "AOA_ALTO",
                              f"Ángulo de ataque alto: {estado.angulo_ataque_deg:.1f}°."))

    # --- Factor de carga ---
    if estado.factor_carga_g > envolvente.g_max or estado.factor_carga_g < envolvente.g_min:
        alertas.append(Alerta(Nivel.PELIGRO, "SOBRECARGA_G",
                              f"Factor de carga fuera de límites: {estado.factor_carga_g:.1f} g "
                              f"(permitido {envolvente.g_min:.1f} a {envolvente.g_max:.1f} g)."))
    elif estado.factor_carga_g > 0.85 * envolvente.g_max:
        alertas.append(Alerta(Nivel.PRECAUCION, "G_ALTO",
                              f"Factor de carga alto: {estado.factor_carga_g:.1f} g."))

    # --- Altitud ---
    if estado.altitud_ft > envolvente.techo_servicio_ft:
        alertas.append(Alerta(Nivel.PELIGRO, "SOBRE_TECHO",
                              f"Sobre el techo de servicio: {estado.altitud_ft:.0f} ft > {envolvente.techo_servicio_ft:.0f} ft."))
    elif estado.altitud_ft > 0.95 * envolvente.techo_servicio_ft:
        alertas.append(Alerta(Nivel.PRECAUCION, "CERCA_TECHO",
                              f"Cerca del techo de servicio: {estado.altitud_ft:.0f} ft."))

    # --- Mach (si el avión tiene límite) ---
    if envolvente.mach_max is not None and estado.mach is not None:
        if estado.mach > envolvente.mach_max:
            alertas.append(Alerta(Nivel.PELIGRO, "EXCESO_MACH",
                                  f"Mach máximo superado: {estado.mach:.2f} > {envolvente.mach_max:.2f}."))
        elif estado.mach > 0.95 * envolvente.mach_max:
            alertas.append(Alerta(Nivel.PRECAUCION, "CERCA_MACH_MAX",
                                  f"Cerca del Mach máximo: {estado.mach:.2f}."))

    nivel = max((a.nivel for a in alertas), default=Nivel.SEGURO)
    return Informe(nivel=nivel, velocidad_perdida_ajustada_kt=vs, alertas=alertas)
