#!/usr/bin/env python3
"""Pruebas del analizador de NOTAM. Ejecutar: python3 test_notam_analyzer.py"""

from datetime import datetime

from notam_analyzer import (
    DEMO_NOTAMS,
    Severity,
    analyze,
    classify,
    load_notams,
    parse_notam,
)

passed = 0


def check(name, condition):
    global passed
    assert condition, f"FALLO: {name}"
    passed += 1
    print(f"  ok - {name}")


# --- Parseo ---
n = parse_notam("A1/26 | MUHA | 2026-12-16T08:00 | 2026-12-16T20:00 | RWY 06/24 CLSD")
check("parsea id y aeropuerto", n.notam_id == "A1/26" and n.airport == "MUHA")
check("texto en mayusculas", n.text == "RWY 06/24 CLSD")

for bad in [
    "sin separadores",
    "A1/26 | MUH | 2026-12-16T08:00 | 2026-12-16T20:00 | RWY CLSD",      # ICAO corto
    "A1/26 | MUHA | no-es-fecha | 2026-12-16T20:00 | RWY CLSD",          # fecha mala
    "A1/26 | MUHA | 2026-12-16T20:00 | 2026-12-16T08:00 | RWY CLSD",     # fin < inicio
    "A1/26 | MUHA | 2026-12-16T08:00 | 2026-12-16T20:00 | ",             # texto vacio
]:
    try:
        parse_notam(bad)
        check(f"rechaza {bad[:30]!r}", False)
    except ValueError:
        check(f"rechaza entrada invalida: {bad[:38]}", True)

# --- Clasificacion ---
cases = [
    ("RWY 06/24 CLSD", Severity.CRITICA),
    ("AD CLSD", Severity.CRITICA),
    ("ILS RWY 06 U/S", Severity.ALTA),
    ("VOR HAV U/S", Severity.ALTA),
    ("BIRD HAZARD NEAR RWY", Severity.ALTA),
    ("TWY B CLSD", Severity.MEDIA),
    ("GRASS CUTTING", Severity.BAJA),
    ("SOMETHING ELSE ENTIRELY", Severity.BAJA),
]
for text, expected in cases:
    notam = parse_notam(f"X/26 | MUHA | 2026-12-16T08:00 | 2026-12-16T20:00 | {text}")
    severity, _ = classify(notam)
    check(f"clasifica {text!r} como {expected.value}", severity is expected)

# RWY CLSD debe ganar a TWY/WIP aunque aparezcan tambien (orden por severidad).
mixed = parse_notam("X/26 | MUHA | 2026-12-16T08:00 | 2026-12-16T20:00 | RWY CLSD DUE TO WIP TWY B")
check("la severidad mayor gana en texto mixto", classify(mixed)[0] is Severity.CRITICA)

# --- Vigencia / solape ---
check("activo dentro de la ventana", n.is_active_at(datetime(2026, 12, 16, 12, 0)))
check("inactivo fuera de la ventana", not n.is_active_at(datetime(2026, 12, 17, 12, 0)))
check("solapa ventana que toca el borde", n.overlaps(datetime(2026, 12, 16, 20, 0), datetime(2026, 12, 16, 22, 0)))
check("no solapa ventana posterior", not n.overlaps(datetime(2026, 12, 17, 0, 0), datetime(2026, 12, 17, 2, 0)))

# --- Analisis completo con la demo ---
notams, errors = load_notams(DEMO_NOTAMS)
check("demo sin errores de parseo", errors == [] and len(notams) == 6)

alerts = analyze(notams, ["MUHA", "MUVR", "MUCC"],
                 datetime(2026, 12, 16, 9, 0), datetime(2026, 12, 16, 13, 0))
check("4 alertas relevantes (fuera: KMIA y el de otro dia)", len(alerts) == 4)
check("primera alerta es la critica de MUHA",
      alerts[0].severity is Severity.CRITICA and alerts[0].notam.airport == "MUHA")
check("ordenadas por severidad descendente",
      [a.severity for a in alerts] ==
      [Severity.CRITICA, Severity.ALTA, Severity.ALTA, Severity.MEDIA])
check("KMIA excluido por no ser aeropuerto de interes",
      all(a.notam.airport != "KMIA" for a in alerts))

# Ventana sin solape -> sin alertas.
none = analyze(notams, ["MUHA"], datetime(2027, 1, 1), datetime(2027, 1, 2))
check("sin alertas fuera de vigencia", none == [])

# load_notams recoge errores sin abortar.
ok, errs = load_notams(["# comentario", "", "basura", DEMO_NOTAMS[0]])
check("load_notams separa ok/errores", len(ok) == 1 and len(errs) == 1)

print(f"\n{passed} pruebas pasaron.")
