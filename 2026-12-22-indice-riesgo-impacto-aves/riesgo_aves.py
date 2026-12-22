"""Índice de riesgo de impacto de aves (bird strike) para operaciones aéreas.

Proyecto diario de seguridad aérea (2026-12-22), en Python sin
dependencias externas.

Idea: antes de un despegue o una aproximación, combinar los factores que
hacen peligroso un impacto con aves —masa del ave, tamaño de la bandada,
altura, fase de vuelo, velocidad del avión, época migratoria, hora del
día y cercanía a agua o humedales— en un índice 0-100 con categoría y
recomendaciones operativas.

No es un modelo certificado: es una herramienta educativa de prevención
que ordena los factores de riesgo de forma transparente y auditable.
"""

from dataclasses import dataclass, field

# Pesos de cada factor; suman 100 para que el índice sea fácil de auditar.
PESOS = {
    "masa": 22,        # un ave grande puede dañar motor o parabrisas
    "bandada": 18,     # muchas aves = impactos múltiples
    "altura": 18,      # la mayoría de impactos ocurre a baja altura
    "fase": 14,        # despegue/aterrizaje: poca altura y poca maniobra
    "velocidad": 10,   # la energía del impacto crece con v^2
    "migracion": 8,    # épocas de paso migratorio
    "hora": 5,         # amanecer/atardecer: más actividad
    "habitat": 5,      # agua/humedales cerca de la pista
}

FASES = {"despegue": 1.0, "ascenso": 0.8, "aproximacion": 0.9,
         "aterrizaje": 1.0, "crucero": 0.2, "rodaje": 0.1}
HORAS = {"amanecer": 1.0, "atardecer": 1.0, "dia": 0.5, "noche": 0.3}
HABITATS = {"humedal": 1.0, "costa": 0.8, "campo": 0.6,
            "urbano": 0.3, "sin_agua": 0.2}


def _limitar(valor: float, minimo: float = 0.0, maximo: float = 1.0) -> float:
    """Recorta un factor normalizado al rango [0, 1]."""
    return max(minimo, min(maximo, valor))


@dataclass
class ObservacionAves:
    """Datos de una observación / escenario de operación."""

    masa_ave_kg: float          # masa típica del ave observada
    cantidad: int               # aves en la bandada (1 = solitaria)
    altura_m: float             # altura sobre el terreno (AGL)
    fase: str                   # ver FASES
    velocidad_kmh: float        # velocidad del avión
    migracion: bool = False     # época de paso migratorio
    hora: str = "dia"           # ver HORAS
    habitat: str = "campo"      # ver HABITATS

    def validar(self) -> None:
        if self.masa_ave_kg <= 0:
            raise ValueError("masa_ave_kg debe ser positiva")
        if self.cantidad < 1:
            raise ValueError("cantidad debe ser al menos 1")
        if self.altura_m < 0:
            raise ValueError("altura_m no puede ser negativa")
        if self.velocidad_kmh < 0:
            raise ValueError("velocidad_kmh no puede ser negativa")
        if self.fase not in FASES:
            raise ValueError(f"fase desconocida: {self.fase!r}")
        if self.hora not in HORAS:
            raise ValueError(f"hora desconocida: {self.hora!r}")
        if self.habitat not in HABITATS:
            raise ValueError(f"habitat desconocido: {self.habitat!r}")


@dataclass
class ResultadoRiesgo:
    indice: float                       # 0-100
    categoria: str                      # bajo / moderado / alto / critico
    factores: dict = field(default_factory=dict)   # aporte por factor
    recomendaciones: list = field(default_factory=list)


def _factores(obs: ObservacionAves) -> dict:
    """Cada factor normalizado a [0, 1]; 1 = peor caso."""
    return {
        # 4 kg (ganso grande) satura el factor masa.
        "masa": _limitar(obs.masa_ave_kg / 4.0),
        # 50 aves saturan el factor bandada; crece de forma sublineal.
        "bandada": _limitar((obs.cantidad ** 0.5) / (50 ** 0.5)),
        # Riesgo máximo en superficie; casi nulo sobre ~3 000 m AGL.
        "altura": _limitar(1.0 - obs.altura_m / 3000.0),
        "fase": FASES[obs.fase],
        # 300 km/h (despegue de un reactor) satura el factor velocidad.
        "velocidad": _limitar(obs.velocidad_kmh / 300.0),
        "migracion": 1.0 if obs.migracion else 0.3,
        "hora": HORAS[obs.hora],
        "habitat": HABITATS[obs.habitat],
    }


def categoria(indice: float) -> str:
    if indice >= 75:
        return "critico"
    if indice >= 55:
        return "alto"
    if indice >= 35:
        return "moderado"
    return "bajo"


def evaluar(obs: ObservacionAves) -> ResultadoRiesgo:
    """Calcula el índice de riesgo y las recomendaciones asociadas."""
    obs.validar()
    factores = _factores(obs)
    aportes = {k: round(PESOS[k] * v, 2) for k, v in factores.items()}
    indice = round(sum(aportes.values()), 1)
    cat = categoria(indice)

    recs = []
    if cat in ("alto", "critico"):
        recs.append("Retrasar la salida/llegada hasta dispersar las aves "
                    "(patrulla de fauna, pirotecnia o láser).")
        recs.append("Avisar a torre y a las aeronaves en secuencia "
                    "(informe de peligro aviario / BIRDTAM).")
    if obs.cantidad >= 10:
        recs.append("Bandada numerosa: evitar atravesarla; considerar "
                    "pista o rumbo alternativo.")
    if obs.masa_ave_kg >= 2:
        recs.append("Aves grandes: riesgo de daño a motor/parabrisas; "
                    "extremar vigilancia en despegue y aproximación.")
    if obs.altura_m < 300 and obs.fase in ("despegue", "aterrizaje"):
        recs.append("Baja altura en fase crítica: luces encendidas y "
                    "tripulación lista para impacto / rechazo de despegue.")
    if cat == "moderado":
        recs.append("Vigilancia reforzada y reporte de avistamientos "
                    "a la unidad de control de fauna.")
    if cat == "bajo":
        recs.append("Operación normal; mantener reporte rutinario de fauna.")
    return ResultadoRiesgo(indice=indice, categoria=cat,
                           factores=aportes, recomendaciones=recs)


def _demo() -> None:
    escenarios = [
        ("Despegue al amanecer, bandada de gansos junto a humedal",
         ObservacionAves(masa_ave_kg=4.0, cantidad=30, altura_m=60,
                         fase="despegue", velocidad_kmh=280,
                         migracion=True, hora="amanecer", habitat="humedal")),
        ("Aproximación diurna, palomas sueltas en zona urbana",
         ObservacionAves(masa_ave_kg=0.35, cantidad=6, altura_m=400,
                         fase="aproximacion", velocidad_kmh=220,
                         hora="dia", habitat="urbano")),
        ("Crucero alto, ave solitaria pequeña",
         ObservacionAves(masa_ave_kg=0.1, cantidad=1, altura_m=8000,
                         fase="crucero", velocidad_kmh=800,
                         hora="dia", habitat="sin_agua")),
    ]
    for nombre, obs in escenarios:
        r = evaluar(obs)
        print(f"== {nombre} ==")
        print(f"Índice de riesgo: {r.indice}/100  Categoría: {r.categoria}")
        print("Aportes:", ", ".join(f"{k}={v}" for k, v in r.factores.items()))
        for rec in r.recomendaciones:
            print(f" - {rec}")
        print()


if __name__ == "__main__":
    _demo()
