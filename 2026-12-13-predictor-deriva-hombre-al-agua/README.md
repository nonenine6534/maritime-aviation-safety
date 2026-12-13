# Predictor de deriva de hombre al agua

**Lenguaje:** Python 3 (solo biblioteca estándar)

## Qué hace

Cuando una persona cae al mar (*man overboard*, MOB), la corriente y el
viento la alejan del punto de caída mientras llega el rescate. Este
programa estima:

- **El datum de búsqueda**: la posición más probable de la persona tras
  un tiempo dado, sumando como vectores la corriente marina y el
  abatimiento por viento (*leeway*, ~2 % de la velocidad del viento para
  una persona en el agua).
- **El radio y el área de búsqueda**: la incertidumbre crece con el
  tiempo, así que el área a rastrear también.
- **Un patrón de búsqueda en cuadrado expansivo** alrededor del datum,
  con sus puntos de giro en latitud/longitud.

## Qué accidente ayuda a evitar

Que una persona caída al agua no sea encontrada a tiempo porque el barco
busca en el punto de caída en vez de donde la deriva la ha llevado. Un
datum bien calculado concentra la búsqueda donde la probabilidad de
hallazgo es mayor y reduce el tiempo de exposición en el agua.

> Modelo educativo simplificado: no sustituye los procedimientos
> oficiales de búsqueda y rescate (manual IAMSAR) ni el juicio del
> capitán.

## Cómo ejecutarlo

```bash
python3 deriva_hombre_al_agua.py   # demo con datos de ejemplo
python3 -m unittest test_deriva -v # pruebas automáticas
```

## Ejemplo (salida de la demo)

Caída frente a La Habana (23.1500, -82.3500), corriente de 1.5 kt hacia
el este, viento de 15 kt del norte, 2 horas transcurridas:

```
Velocidad de deriva : 1.53 kt
Rumbo de deriva     : 101°
Distancia derivada  : 3.06 nm
Datum de búsqueda   : 023°08.40'N 082°17.74'W (23.1400, -82.2956)
Radio de búsqueda   : 1.10 nm
Área de búsqueda    : 13.0 km²
```

Es decir: en dos horas la persona ya está a unas 3 millas náuticas del
punto de caída, y el área a rastrear supera los 13 km². Buscar pronto y
en el datum correcto salva vidas.

## Uso como módulo

```python
from deriva_hombre_al_agua import predecir_deriva, patron_cuadrado_expansivo

p = predecir_deriva(
    lat_caida=23.15, lon_caida=-82.35, horas=2.0,
    corriente_kt=1.5, corriente_hacia_deg=90.0,   # hacia el este
    viento_kt=15.0, viento_desde_deg=0.0,          # desde el norte
)
print(p.lat, p.lon, p.radio_busqueda_nm)
puntos = patron_cuadrado_expansivo(p.lat, p.lon, separacion_nm=0.5)
```
