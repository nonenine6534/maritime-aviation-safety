# -*- coding: utf-8 -*-
"""Demo sin Odoo: prueba la lógica de vencimiento con datos de ejemplo."""
import importlib.util
import os
from datetime import date

# Carga models/mantenimiento.py sin pasar por el paquete del módulo.
ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                    "models", "mantenimiento.py")
spec = importlib.util.spec_from_file_location("mantenimiento", ruta)
mantenimiento = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mantenimiento)

hoy = date(2026, 12, 25)

casos = [
    # (tarea, última fecha, intervalo días, horas actuales,
    #  horas última vez, intervalo horas, estado esperado)
    ("Cambio de aceite y filtros", date(2026, 10, 1), 90, 510, 250, 250,
     "vencido"),   # 510 h >= límite de 500 h
    ("Revisión de bomba de achique", date(2026, 10, 6), 90, 480, 250, 250,
     "proximo"),   # vence por fecha en 10 días
    ("Inspección de extintores", date(2026, 12, 1), 180, 300, 250, 0,
     "ok"),        # solo vence por fecha, y falta mucho
]

for tarea, ultima, dias, horas, horas_ult, int_horas, esperado in casos:
    fecha_limite = mantenimiento.proxima_fecha(ultima, dias)
    limite = mantenimiento.horas_limite(horas_ult, int_horas)
    estado, motivo = mantenimiento.calcular_estado(
        hoy, fecha_limite, horas, limite)
    print("%-32s -> %-8s (%s)" % (tarea, estado, motivo))
    assert estado == esperado, (tarea, estado, esperado)

# Casos borde: sin intervalo de horas no vence por horas; justo en el
# límite de horas ya está vencido.
assert mantenimiento.horas_limite(100, 0) is None
assert mantenimiento.calcular_estado(hoy, None, 500, 500)[0] == "vencido"
assert mantenimiento.calcular_estado(hoy, None, 100, 500)[0] == "ok"

print("Todas las comprobaciones pasaron.")
