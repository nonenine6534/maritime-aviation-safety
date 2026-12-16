#!/usr/bin/env python3
"""
Analizador de NOTAM con alertas.

Lee NOTAMs en el formato ICAO simplificado usado en este proyecto,
extrae sus campos, clasifica su severidad y avisa si afectan a un
aeropuerto / ventana de vuelo planificada.

Objetivo de seguridad: que un piloto o despachador no pase por alto
un aviso critico (pista cerrada, ayudas a la navegacion fuera de
servicio, espacio aereo restringido) antes de despegar o aterrizar.

Formato de entrada (una linea por NOTAM, campos separados por '|'):
    ID | AEROPUERTO | INICIO_ISO | FIN_ISO | TEXTO

Ejemplo:
    A0123/26 | MUHA | 2026-12-16T08:00 | 2026-12-16T20:00 | RWY 06/24 CLSD

No es una herramienta operacional certificada: es un proyecto de
estudio que muestra como estructurar el analisis y las alertas.
"""

from __future__ import annotations

import re
import sys
from dataclasses import dataclass
from datetime import datetime
from enum import Enum


class Severity(Enum):
    CRITICA = "CRITICA"
    ALTA = "ALTA"
    MEDIA = "MEDIA"
    BAJA = "BAJA"


# Palabras clave -> (severidad, descripcion legible).
# Se evalua de mayor a menor severidad; gana la primera coincidencia.
KEYWORD_RULES: list[tuple[Severity, tuple[str, ...], str]] = [
    (Severity.CRITICA, ("RWY", "CLSD"), "Pista cerrada"),
    (Severity.CRITICA, ("AD CLSD",), "Aerodromo cerrado"),
    (Severity.CRITICA, ("AERODROME CLOSED",), "Aerodromo cerrado"),
    (Severity.CRITICA, ("PROHIBITED",), "Espacio aereo prohibido activo"),
    (Severity.CRITICA, ("RESTRICTED AREA ACT",), "Espacio aereo restringido activo"),
    (Severity.ALTA, ("ILS", "U/S"), "ILS fuera de servicio"),
    (Severity.ALTA, ("VOR", "U/S"), "VOR fuera de servicio"),
    (Severity.ALTA, ("GP U/S", "LOC U/S"), "Componente ILS fuera de servicio"),
    (Severity.ALTA, ("BIRD", "HAZARD"), "Peligro de aves"),
    (Severity.ALTA, ("CRANE",), "Grua / obstaculo temporal"),
    (Severity.MEDIA, ("TWY", "CLSD"), "Calle de rodaje cerrada"),
    (Severity.MEDIA, ("APRON", "CLSD"), "Plataforma cerrada"),
    (Severity.MEDIA, ("LGT", "U/S"), "Luces fuera de servicio"),
    (Severity.MEDIA, ("WIP",), "Trabajos en curso"),
    (Severity.BAJA, ("GRASS CUTTING",), "Corte de hierba"),
    (Severity.BAJA, ("FIRE", "EXERCISE"), "Ejercicio de bomberos"),
]

ICAO_RE = re.compile(r"^[A-Z]{4}$")


@dataclass
class Notam:
    notam_id: str
    airport: str          # codigo ICAO, ej. MUHA (La Habana)
    start: datetime
    end: datetime
    text: str

    def is_active_at(self, moment: datetime) -> bool:
        return self.start <= moment <= self.end

    def overlaps(self, window_start: datetime, window_end: datetime) -> bool:
        return self.start <= window_end and window_start <= self.end


@dataclass
class Alert:
    notam: Notam
    severity: Severity
    description: str
    reason: str

    def __str__(self) -> str:
        n = self.notam
        return (
            f"[{self.severity.value}] {n.airport} {n.notam_id}: "
            f"{self.description} ({self.reason}) "
            f"vigente {n.start:%Y-%m-%d %H:%M} -> {n.end:%Y-%m-%d %H:%M} :: {n.text}"
        )


def parse_notam(line: str) -> Notam:
    """Parsea una linea 'ID | ICAO | INICIO | FIN | TEXTO'. Lanza ValueError si es invalida."""
    parts = [p.strip() for p in line.split("|")]
    if len(parts) != 5:
        raise ValueError(f"Se esperaban 5 campos separados por '|': {line!r}")
    notam_id, airport, start_raw, end_raw, text = parts
    if not ICAO_RE.match(airport):
        raise ValueError(f"Codigo ICAO invalido: {airport!r}")
    try:
        start = datetime.fromisoformat(start_raw)
        end = datetime.fromisoformat(end_raw)
    except ValueError as exc:
        raise ValueError(f"Fecha invalida en {line!r}: {exc}") from exc
    if end < start:
        raise ValueError(f"El fin es anterior al inicio en {notam_id}")
    if not text:
        raise ValueError(f"Texto vacio en {notam_id}")
    return Notam(notam_id, airport, start, end, text.upper())


def classify(notam: Notam) -> tuple[Severity, str]:
    """Clasifica por palabras clave. Sin coincidencia -> BAJA / 'Aviso general'."""
    for severity, keywords, description in KEYWORD_RULES:
        if all(kw in notam.text for kw in keywords):
            return severity, description
    return Severity.BAJA, "Aviso general"


def analyze(
    notams: list[Notam],
    airports: list[str],
    window_start: datetime,
    window_end: datetime,
) -> list[Alert]:
    """
    Devuelve alertas solo para los aeropuertos de interes (salida,
    destino y alternativos) cuyo NOTAM solape la ventana del vuelo,
    ordenadas de mayor a menor severidad y luego por inicio.
    """
    wanted = {a.upper() for a in airports}
    order = {s: i for i, s in enumerate(Severity)}
    alerts: list[Alert] = []
    for notam in notams:
        if notam.airport not in wanted:
            continue
        if not notam.overlaps(window_start, window_end):
            continue
        severity, description = classify(notam)
        alerts.append(Alert(notam, severity, description,
                            "solapa la ventana del vuelo"))
    alerts.sort(key=lambda a: (order[a.severity], a.notam.start))
    return alerts


def load_notams(lines: list[str]) -> tuple[list[Notam], list[str]]:
    """Parsea lineas ignorando vacias y comentarios (#). Devuelve (ok, errores)."""
    notams, errors = [], []
    for line in lines:
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        try:
            notams.append(parse_notam(line))
        except ValueError as exc:
            errors.append(str(exc))
    return notams, errors


DEMO_NOTAMS = [
    "A0123/26 | MUHA | 2026-12-16T08:00 | 2026-12-16T20:00 | RWY 06/24 CLSD DUE TO WIP",
    "A0124/26 | MUHA | 2026-12-16T06:00 | 2026-12-17T06:00 | ILS RWY 06 U/S",
    "B0456/26 | MUVR | 2026-12-16T10:00 | 2026-12-16T18:00 | BIRD HAZARD NEAR RWY 06",
    "C0789/26 | MUCC | 2026-12-16T09:00 | 2026-12-16T12:00 | TWY B CLSD",
    "D0010/26 | MUHA | 2026-12-20T08:00 | 2026-12-20T12:00 | GRASS CUTTING NEAR TWY A",
    "E0011/26 | KMIA | 2026-12-16T08:00 | 2026-12-16T20:00 | RWY 09/27 CLSD",
]


def demo() -> int:
    """Vuelo MUHA -> MUVR (alternativo MUCC) el 2026-12-16, 09:00-13:00."""
    notams, errors = load_notams(DEMO_NOTAMS)
    for err in errors:
        print(f"ERROR de parseo: {err}")
    alerts = analyze(
        notams,
        airports=["MUHA", "MUVR", "MUCC"],
        window_start=datetime(2026, 12, 16, 9, 0),
        window_end=datetime(2026, 12, 16, 13, 0),
    )
    print("Alertas NOTAM para MUHA -> MUVR (alt. MUCC), 2026-12-16 09:00-13:00")
    for alert in alerts:
        print(" ", alert)
    critical = sum(1 for a in alerts if a.severity is Severity.CRITICA)
    print(f"Total: {len(alerts)} alertas, {critical} critica(s).")
    if critical:
        print("RECOMENDACION: revisar el plan de vuelo antes de despegar.")
    return 0


if __name__ == "__main__":
    sys.exit(demo())
