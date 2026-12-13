#!/usr/bin/env python3
"""
Predictor de deriva de hombre al agua (Man Overboard, MOB).

Cuando una persona cae al mar, cada minuto cuenta: la corriente y el
viento la alejan del punto de caída. Este programa estima dónde estará
tras un tiempo dado (el "datum" de búsqueda), qué radio debe cubrir el
área de búsqueda y genera los puntos de un patrón de búsqueda en
cuadrado expansivo alrededor del datum.

Modelo simplificado (con fines educativos, no sustituye los manuales
oficiales de búsqueda y rescate como el IAMSAR):

  velocidad de deriva = corriente marina + abatimiento por viento
  abatimiento (leeway) = factor * velocidad del viento, en la
                         dirección hacia donde sopla el viento

La incertidumbre crece con el tiempo, así que el radio de búsqueda
también:  radio = incertidumbre inicial + error por hora * horas.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

# 1 milla náutica = 1 minuto de latitud; 1 nudo = 1 milla náutica/hora.
MILLAS_POR_GRADO_LAT = 60.0


@dataclass
class Prediccion:
    """Resultado de la predicción de deriva."""

    lat: float                 # latitud del datum (grados, +N / -S)
    lon: float                 # longitud del datum (grados, +E / -W)
    distancia_deriva_nm: float # millas náuticas derivadas desde la caída
    rumbo_deriva_deg: float    # rumbo de la deriva (0=N, 90=E)
    velocidad_deriva_kt: float # velocidad de deriva en nudos
    radio_busqueda_nm: float   # radio del área de búsqueda recomendada
    area_busqueda_km2: float   # área del círculo de búsqueda en km²


def _vector(velocidad_kt: float, rumbo_deg: float) -> tuple[float, float]:
    """Convierte velocidad/rumbo en componentes (este, norte) en nudos."""
    rad = math.radians(rumbo_deg)
    return velocidad_kt * math.sin(rad), velocidad_kt * math.cos(rad)


def _desplazar(lat: float, lon: float, este_nm: float, norte_nm: float) -> tuple[float, float]:
    """Desplaza un punto (lat, lon) una distancia en millas náuticas."""
    nueva_lat = lat + norte_nm / MILLAS_POR_GRADO_LAT
    # Un grado de longitud se acorta al acercarse a los polos.
    millas_por_grado_lon = MILLAS_POR_GRADO_LAT * math.cos(math.radians(lat))
    nueva_lon = lon + este_nm / millas_por_grado_lon
    # Normalizar la longitud al rango [-180, 180).
    nueva_lon = (nueva_lon + 180.0) % 360.0 - 180.0
    return nueva_lat, nueva_lon


def predecir_deriva(
    lat_caida: float,
    lon_caida: float,
    horas: float,
    corriente_kt: float,
    corriente_hacia_deg: float,
    viento_kt: float,
    viento_desde_deg: float,
    factor_abatimiento: float = 0.02,
    incertidumbre_inicial_nm: float = 0.5,
    error_por_hora_nm: float = 0.3,
) -> Prediccion:
    """
    Predice la posición de una persona a la deriva.

    Parámetros:
      lat_caida, lon_caida: posición donde cayó al agua (grados).
      horas: tiempo transcurrido desde la caída.
      corriente_kt: velocidad de la corriente marina (nudos).
      corriente_hacia_deg: rumbo hacia donde va la corriente (0=N, 90=E).
      viento_kt: velocidad del viento (nudos).
      viento_desde_deg: dirección DESDE donde sopla el viento
                        (convención meteorológica: 270 = viento del oeste).
      factor_abatimiento: fracción del viento que empuja a la persona
                           (una persona en el agua ~2 %; un bote mayor).
      incertidumbre_inicial_nm: error inicial de la posición de caída.
      error_por_hora_nm: cuánto crece la incertidumbre cada hora.
    """
    if horas < 0:
        raise ValueError("Las horas transcurridas no pueden ser negativas.")
    if not -90.0 <= lat_caida <= 90.0:
        raise ValueError("La latitud debe estar entre -90 y 90 grados.")

    # Componentes de la corriente.
    este_c, norte_c = _vector(corriente_kt, corriente_hacia_deg)

    # El viento empuja hacia donde sopla: rumbo contrario al de origen.
    viento_hacia = (viento_desde_deg + 180.0) % 360.0
    este_v, norte_v = _vector(viento_kt * factor_abatimiento, viento_hacia)

    este_kt = este_c + este_v
    norte_kt = norte_c + norte_v

    velocidad_kt = math.hypot(este_kt, norte_kt)
    rumbo_deg = (math.degrees(math.atan2(este_kt, norte_kt)) + 360.0) % 360.0

    este_nm = este_kt * horas
    norte_nm = norte_kt * horas
    lat, lon = _desplazar(lat_caida, lon_caida, este_nm, norte_nm)

    radio_nm = incertidumbre_inicial_nm + error_por_hora_nm * horas
    # 1 milla náutica = 1.852 km.
    area_km2 = math.pi * (radio_nm * 1.852) ** 2

    return Prediccion(
        lat=lat,
        lon=lon,
        distancia_deriva_nm=velocidad_kt * horas,
        rumbo_deriva_deg=rumbo_deg,
        velocidad_deriva_kt=velocidad_kt,
        radio_busqueda_nm=radio_nm,
        area_busqueda_km2=area_km2,
    )


def patron_cuadrado_expansivo(
    lat_datum: float, lon_datum: float, separacion_nm: float, piernas: int = 6
) -> list[tuple[float, float]]:
    """
    Genera los puntos de giro de un patrón de búsqueda en cuadrado
    expansivo (expanding square) centrado en el datum: se empieza en el
    centro y cada dos piernas la distancia crece una separación.
    """
    if separacion_nm <= 0:
        raise ValueError("La separación entre piernas debe ser positiva.")
    puntos = [(lat_datum, lon_datum)]
    este_nm = norte_nm = 0.0
    # Rumbos del patrón: N, E, S, W, N, E... (giros de 90° a la derecha).
    rumbos = [0.0, 90.0, 180.0, 270.0]
    for i in range(piernas):
        longitud = separacion_nm * (i // 2 + 1)
        de, dn = _vector(longitud, rumbos[i % 4])
        este_nm += de
        norte_nm += dn
        puntos.append(_desplazar(lat_datum, lon_datum, este_nm, norte_nm))
    return puntos


def _formatear_coordenada(valor: float, positivo: str, negativo: str) -> str:
    """Formatea grados decimales como grados y minutos (p. ej. 23°08.4'N)."""
    hemisferio = positivo if valor >= 0 else negativo
    absoluto = abs(valor)
    grados = int(absoluto)
    minutos = (absoluto - grados) * 60.0
    return f"{grados:03d}°{minutos:05.2f}'{hemisferio}"


def demo() -> None:
    """Ejemplo: caída frente a La Habana, 2 horas de deriva."""
    print("=== Predictor de deriva de hombre al agua (demo) ===")
    print("Caída: 23.1500, -82.3500 (frente a La Habana)")
    print("Corriente: 1.5 kt hacia el este (90°) | Viento: 15 kt del norte (0°)")
    print("Tiempo transcurrido: 2.0 h\n")

    p = predecir_deriva(
        lat_caida=23.15,
        lon_caida=-82.35,
        horas=2.0,
        corriente_kt=1.5,
        corriente_hacia_deg=90.0,
        viento_kt=15.0,
        viento_desde_deg=0.0,
    )

    print(f"Velocidad de deriva : {p.velocidad_deriva_kt:.2f} kt")
    print(f"Rumbo de deriva     : {p.rumbo_deriva_deg:.0f}°")
    print(f"Distancia derivada  : {p.distancia_deriva_nm:.2f} nm")
    print(
        "Datum de búsqueda   : "
        f"{_formatear_coordenada(p.lat, 'N', 'S')} "
        f"{_formatear_coordenada(p.lon, 'E', 'W')} "
        f"({p.lat:.4f}, {p.lon:.4f})"
    )
    print(f"Radio de búsqueda   : {p.radio_busqueda_nm:.2f} nm")
    print(f"Área de búsqueda    : {p.area_busqueda_km2:.1f} km²")

    print("\nPatrón de cuadrado expansivo (separación 0.5 nm):")
    for i, (lat, lon) in enumerate(patron_cuadrado_expansivo(p.lat, p.lon, 0.5)):
        print(f"  Punto {i}: {lat:.4f}, {lon:.4f}")


if __name__ == "__main__":
    demo()
