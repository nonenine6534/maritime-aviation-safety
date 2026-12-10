"""Demo del monitor de envolvente de vuelo con escenarios de ejemplo."""

from envolvente_vuelo import Envolvente, EstadoVuelo, evaluar

# Avión ligero genérico (valores tipo Cessna 172, solo de ejemplo).
avion = Envolvente()

escenarios = [
    ("Crucero tranquilo", EstadoVuelo(110, 6500, 3.0)),
    ("Aproximación lenta", EstadoVuelo(62, 800, 11.0, configuracion="aterrizaje")),
    ("Viraje cerrado a baja velocidad", EstadoVuelo(70, 3000, 14.5, factor_carga_g=2.0)),
    ("Descenso demasiado rápido", EstadoVuelo(170, 4000, 1.0)),
    ("Subiendo cerca del techo", EstadoVuelo(75, 13800, 8.0)),
]

for nombre, estado in escenarios:
    informe = evaluar(avion, estado)
    print(f"[{informe.nivel.name:<10}] {nombre}: {informe.resumen}")
