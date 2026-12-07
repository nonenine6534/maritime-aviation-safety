"""
Demo de la alarma de colisión CPA/TCPA.

Escenario: el buque propio "Habana" navega hacia el norte a 12 nudos.
Tres buques objetivo con rumbos distintos. Ejecuta con:

    python3 demo.py
"""

from cpa_tcpa import Buque, analizar_trafico

# Buque propio: en el origen, rumbo norte (0°), 12 nudos.
propio = Buque.desde_rumbo("Habana", 0.0, 0.0, 12, 0)

# Objetivos de ejemplo (posición en mn, velocidad en nudos, rumbo en grados).
objetivos = [
    # Viene de frente por el mismo rumbo: colisión casi segura.
    Buque.desde_rumbo("Caribe Star", 0.0, 10.0, 12, 180),
    # Cruza por estribor a distancia prudente.
    Buque.desde_rumbo("Mar Azul", 6.0, 4.0, 10, 270),
    # Se aleja por la popa: sin riesgo.
    Buque.desde_rumbo("Viento Norte", -3.0, -8.0, 8, 0),
]

if __name__ == "__main__":
    print(f"Buque propio: {propio.nombre} "
          f"({propio.x}, {propio.y}) mn, rumbo norte, 12 nudos\n")
    for encuentro in analizar_trafico(propio, objetivos):
        print(f"[{encuentro.nivel:10s}] {encuentro.mensaje}")
        print(f"            Distancia actual: {encuentro.distancia_mn:.2f} mn | "
              f"CPA: {encuentro.cpa_mn:.2f} mn | TCPA: {encuentro.tcpa_min:.1f} min\n")
