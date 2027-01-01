#!/usr/bin/env python3
"""
Calculadora de ventana de marea y resguardo bajo quilla (UKC)
=============================================================

Ayuda a decidir a qué horas un buque puede entrar o salir de puerto
sin tocar fondo, calculando el resguardo bajo quilla (Under Keel
Clearance, UKC) a lo largo del día a partir de la tabla de mareas.

Conceptos:
  - Sonda cartografiada (charted depth): profundidad del canal
    referida al datum de la carta (normalmente la bajamar mínima).
  - Altura de marea: cuánto sube el agua sobre ese datum en cada hora.
  - Calado: parte sumergida del buque.
  - Asiento dinámico (squat): hundimiento extra del buque al avanzar
    por aguas someras; crece con el cuadrado de la velocidad.
  - UKC = sonda + marea - calado - squat - margen de seguridad.

La marea entre pleamar y bajamar se interpola con una curva coseno
(modelo semidiurno simplificado, suficiente para planificar; para
navegar de verdad se usa la tabla oficial del puerto).

Uso:
    python3 ventana_marea_ukc.py          # demo con datos de ejemplo
    python3 -m unittest -v                # pruebas
"""

import math
from dataclasses import dataclass


@dataclass
class ExtremoMarea:
    """Una pleamar o bajamar: hora del día (0-24) y altura en metros."""
    hora: float
    altura_m: float


@dataclass
class Buque:
    nombre: str
    calado_m: float          # calado máximo (metros)
    velocidad_nudos: float   # velocidad prevista en el canal
    coeficiente_bloque: float = 0.80  # 0.6 fino (portacontenedores) - 0.85 lleno (petrolero)


def altura_marea(extremos, hora):
    """Altura de marea (m) a una hora dada, interpolando con coseno.

    `extremos` debe cubrir el día: lista ordenada de pleamares y
    bajamares alternadas. Fuera del rango se devuelve el extremo más
    cercano.
    """
    if not extremos:
        raise ValueError("Se necesita al menos un extremo de marea")
    if hora <= extremos[0].hora:
        return extremos[0].altura_m
    if hora >= extremos[-1].hora:
        return extremos[-1].altura_m
    for a, b in zip(extremos, extremos[1:]):
        if a.hora <= hora <= b.hora:
            # Fracción del semiciclo (0 en a, 1 en b); el coseno da
            # pendiente cero en los extremos, como la marea real.
            fraccion = (hora - a.hora) / (b.hora - a.hora)
            return a.altura_m + (b.altura_m - a.altura_m) * (
                1 - math.cos(math.pi * fraccion)) / 2
    raise AssertionError("hora fuera de los tramos")  # no debería pasar


def squat_m(buque, sonda_m):
    """Asiento dinámico estimado (m), fórmula simplificada de Barrass.

    squat ≈ Cb * V^2 / 100 en aguas abiertas; en canal confinado se
    duplica aproximadamente. Aquí se aplica el factor de canal cuando
    la sonda es menor que el doble del calado.
    """
    base = buque.coeficiente_bloque * buque.velocidad_nudos ** 2 / 100
    if sonda_m < 2 * buque.calado_m:
        base *= 2  # canal confinado
    return base


def ukc_m(buque, sonda_cartografiada_m, altura_marea_m, margen_seguridad_m=0.5):
    """Resguardo bajo quilla disponible (m). Negativo = toca fondo."""
    return (sonda_cartografiada_m + altura_marea_m
            - buque.calado_m
            - squat_m(buque, sonda_cartografiada_m + altura_marea_m)
            - margen_seguridad_m)


def ventanas_seguras(buque, sonda_m, extremos, margen_m=0.5, paso_min=5):
    """Intervalos del día (hora_inicio, hora_fin) con UKC >= 0.

    Recorre el día en pasos de `paso_min` minutos y agrupa los tramos
    seguros consecutivos.
    """
    ventanas = []
    inicio = None
    pasos = int(24 * 60 / paso_min)
    for i in range(pasos + 1):
        hora = i * paso_min / 60
        seguro = ukc_m(buque, sonda_m, altura_marea(extremos, hora), margen_m) >= 0
        if seguro and inicio is None:
            inicio = hora
        elif not seguro and inicio is not None:
            ventanas.append((inicio, hora - paso_min / 60))
            inicio = None
    if inicio is not None:
        ventanas.append((inicio, 24.0))
    return ventanas


def hora_a_texto(hora):
    h = int(hora) % 24
    m = int(round((hora - int(hora)) * 60))
    if m == 60:
        h, m = (h + 1) % 24, 0
    return f"{h:02d}:{m:02d}"


def demo():
    # Ejemplo: granelero entrando a un puerto con canal de 11 m de sonda.
    buque = Buque("Granelero de ejemplo", calado_m=11.8,
                  velocidad_nudos=6, coeficiente_bloque=0.82)
    sonda = 11.0
    # Tabla de mareas del día (pleamares y bajamares alternadas).
    extremos = [
        ExtremoMarea(0.0, 0.4),    # bajamar de madrugada
        ExtremoMarea(6.2, 2.1),    # pleamar mañana
        ExtremoMarea(12.4, 0.3),   # bajamar mediodía
        ExtremoMarea(18.6, 2.3),   # pleamar tarde
        ExtremoMarea(24.0, 0.5),   # bajamar noche
    ]
    print(f"Buque: {buque.nombre}, calado {buque.calado_m} m, "
          f"{buque.velocidad_nudos} nudos en el canal")
    print(f"Sonda cartografiada del canal: {sonda} m")
    print(f"Squat estimado: {squat_m(buque, sonda + 2.0):.2f} m\n")
    print("Hora   Marea (m)   UKC (m)   Estado")
    for hora in range(0, 25, 2):
        marea = altura_marea(extremos, float(hora))
        ukc = ukc_m(buque, sonda, marea)
        estado = "SEGURO" if ukc >= 0 else "NO ENTRAR"
        print(f"{hora_a_texto(hora)}   {marea:8.2f}   {ukc:7.2f}   {estado}")
    print("\nVentanas seguras de entrada/salida (UKC >= 0, margen 0.5 m):")
    for ini, fin in ventanas_seguras(buque, sonda, extremos):
        print(f"  {hora_a_texto(ini)} - {hora_a_texto(fin)}")
    print("\nReducir la velocidad baja el squat y ensancha la ventana:")
    lento = Buque(buque.nombre, buque.calado_m, 4, buque.coeficiente_bloque)
    for ini, fin in ventanas_seguras(lento, sonda, extremos):
        print(f"  a 4 nudos: {hora_a_texto(ini)} - {hora_a_texto(fin)}")


if __name__ == "__main__":
    demo()
