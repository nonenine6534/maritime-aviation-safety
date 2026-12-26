# -*- coding: utf-8 -*-
"""Demo sin Odoo: prueba la lógica de stock/vencimiento con ejemplos."""
import importlib.util
import os
from datetime import date

# Carga models/inventario.py sin pasar por el paquete del módulo.
ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                    "models", "inventario.py")
spec = importlib.util.spec_from_file_location("inventario", ruta)
inventario = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inventario)

hoy = date(2026, 12, 26)

casos = [
    # (artículo, stock, mínimo, vencimiento, estado esperado)
    ("Chalecos salvavidas", 12, 10, date(2026, 11, 30),
     "vencido"),      # hay stock, pero la inspección venció
    ("Extintores CO2 5 kg", 2, 6, date(2027, 6, 30),
     "bajo_minimo"),  # faltan 4 para el mínimo
    ("Bengalas de mano rojas", 8, 6, date(2027, 1, 15),
     "por_vencer"),   # vence en 20 días (aviso a 30)
    ("Botiquín de primeros auxilios", 2, 1, date(2027, 9, 30),
     "ok"),
    ("Impulsor de bomba de achique", 3, 2, None,
     "ok"),           # repuesto sin vencimiento
]

for nombre, stock, minimo, vence, esperado in casos:
    estado, motivo = inventario.calcular_estado(hoy, stock, minimo, vence)
    print("%-34s -> %-12s (%s)" % (nombre, estado, motivo))
    assert estado == esperado, (nombre, estado, esperado)

# Casos borde y cálculos de reposición.
assert inventario.faltante_para_minimo(2, 6) == 4
assert inventario.faltante_para_minimo(8, 6) == 0
assert inventario.sugerencia_reposicion(2, 6) == 10  # hasta el doble: 12
assert inventario.sugerencia_reposicion(12, 6) == 0
assert inventario.dias_para_vencer(hoy, None) is None
# Vencido gana sobre bajo mínimo; vencer hoy no es estar vencido.
assert inventario.calcular_estado(hoy, 0, 5, date(2026, 12, 1))[0] == "vencido"
assert inventario.calcular_estado(hoy, 5, 5, hoy)[0] == "por_vencer"
assert inventario.calcular_estado(hoy, 0, 5, None)[0] == "bajo_minimo"

print("Todas las comprobaciones pasaron.")
