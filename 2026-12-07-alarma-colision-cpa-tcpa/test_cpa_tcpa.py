"""Pruebas automáticas de la alarma de colisión CPA/TCPA.

Ejecuta con:  python3 test_cpa_tcpa.py
"""

import math
from cpa_tcpa import Buque, analizar_encuentro


def test_colision_frontal():
    """Dos buques de frente por el mismo rumbo: CPA ~ 0, TCPA = 12.5 min."""
    propio = Buque.desde_rumbo("A", 0, 0, 12, 0)
    objetivo = Buque.desde_rumbo("B", 0, 5, 12, 180)
    e = analizar_encuentro(propio, objetivo)
    assert abs(e.cpa_mn) < 1e-6, f"CPA esperado ~0, fue {e.cpa_mn}"
    assert abs(e.tcpa_min - 12.5) < 0.01, f"TCPA esperado 12.5, fue {e.tcpa_min}"
    assert e.nivel == "PELIGRO", f"nivel esperado PELIGRO, fue {e.nivel}"


def test_buques_que_se_alejan():
    """El objetivo se aleja: el CPA ya pasó, nivel SEGURO."""
    propio = Buque.desde_rumbo("A", 0, 0, 10, 0)
    objetivo = Buque.desde_rumbo("B", 0, -5, 10, 180)
    e = analizar_encuentro(propio, objetivo)
    assert e.tcpa_min < 0, "TCPA debe ser negativo si se alejan"
    assert e.nivel == "SEGURO"


def test_misma_velocidad_y_rumbo():
    """Velocidad relativa cero: la distancia nunca cambia, sin alarma."""
    propio = Buque.desde_rumbo("A", 0, 0, 10, 90)
    objetivo = Buque.desde_rumbo("B", 3, 0, 10, 90)
    e = analizar_encuentro(propio, objetivo)
    assert abs(e.cpa_mn - 3.0) < 1e-6, f"CPA esperado 3, fue {e.cpa_mn}"
    assert e.nivel == "SEGURO"


def test_precaucion():
    """CPA de 0.8 mn en 20 min: PRECAUCIÓN, no PELIGRO."""
    propio = Buque.desde_rumbo("A", 0, 0, 12, 0)
    objetivo = Buque.desde_rumbo("B", 0.8, 8, 12, 180)
    e = analizar_encuentro(propio, objetivo)
    assert abs(e.cpa_mn - 0.8) < 1e-6, f"CPA esperado 0.8, fue {e.cpa_mn}"
    assert e.nivel == "PRECAUCIÓN", f"nivel esperado PRECAUCIÓN, fue {e.nivel}"


def test_umbrales_personalizados():
    """Con umbrales más estrictos el mismo encuentro sube a PELIGRO."""
    propio = Buque.desde_rumbo("A", 0, 0, 12, 0)
    objetivo = Buque.desde_rumbo("B", 0.8, 8, 12, 180)
    e = analizar_encuentro(propio, objetivo,
                           cpa_peligro=1.0, tcpa_peligro=30.0)
    assert e.nivel == "PELIGRO"


if __name__ == "__main__":
    pruebas = [v for k, v in sorted(globals().items())
               if k.startswith("test_")]
    for prueba in pruebas:
        prueba()
        print(f"OK  {prueba.__name__}")
    print(f"\n{len(pruebas)} pruebas pasadas.")
