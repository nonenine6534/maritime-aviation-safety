# Detector de anomalías en datos AIS

Lee informes AIS simplificados en CSV y señala los que no cuadran con la
física ni con el comportamiento normal de un buque. Cada anomalía puede
indicar un fallo del equipo, un error de transmisión, una suplantación de
identidad (*spoofing*) o un buque que apaga su AIS para navegar «a oscuras».

## Qué accidente ayuda a evitar

Las colisiones y los abordajes por información falsa o incompleta: un buque
que emite posiciones imposibles, que usa el MMSI de otro o que desaparece
del mapa deja de ser visible para los demás y para el control de tráfico
(VTS). Detectar estos datos anómalos a tiempo permite avisar al puente de
mando y no fiarse de un tráfico que no existe — o que existe y no se ve.

## Qué detecta

| Anomalía | Condición |
|---|---|
| `POSICION_INVALIDA` | latitud/longitud fuera de rango, o (0, 0) |
| `VELOCIDAD_IMPOSIBLE` | velocidad informada mayor de 50 nudos (o negativa) |
| `SALTO_POSICION` | velocidad implícita entre dos informes mayor de 60 nudos |
| `RUMBO_BRUSCO` | giro de más de 90° en menos de 5 minutos a 5 nudos o más |
| `SILENCIO_AIS` | más de 30 minutos sin informes del mismo buque |
| `MMSI_DUPLICADO` | mismo MMSI en dos sitios a más de 1 mn con menos de 60 s de diferencia |

Los umbrales están definidos como constantes al inicio de
`ais_anomaly.cpp` y se pueden ajustar a cada zona o tipo de buque.

## Cómo ejecutarlo

Requiere un compilador C++17 (g++ o clang++), sin dependencias externas.

```bash
g++ -std=c++17 -Wall -Wextra -O2 -o ais_anomaly ais_anomaly.cpp
./ais_anomaly sample_ais.csv   # analiza los datos de ejemplo
./ais_anomaly mis_datos.csv    # analiza otro archivo CSV
bash test.sh                   # compila y ejecuta las pruebas automáticas
```

Formato del CSV (una línea por informe, `#` para comentarios):

```
mmsi,fecha_hora,lat,lon,sog,cog
636019001,2026-12-09T08:00:00Z,23.00,-82.40,12,0
```

## Ejemplo

```
$ ./ais_anomaly sample_ais.csv
[SALTO_POSICION] MMSI 636019002 2026-12-09T08:05:00Z — recorrió 102.1 mn en 5 min (velocidad implícita 1225 nudos)
[SILENCIO_AIS] MMSI 636019004 2026-12-09T08:45:00Z — sin informes durante 45 minutos (posible AIS apagado)
[MMSI_DUPLICADO] MMSI 636019006 2026-12-09T08:00:30Z — mismo MMSI a 48.0 mn de distancia con solo 30 s de diferencia: dos buques o suplantación

Resumen: 16 informes de 7 buques, 6 anomalías.
  MMSI_DUPLICADO: 1
  POSICION_INVALIDA: 1
  RUMBO_BRUSCO: 1
  SALTO_POSICION: 1
  SILENCIO_AIS: 1
  VELOCIDAD_IMPOSIBLE: 1
```

## Archivos

- `ais_anomaly.cpp` — lector CSV, agrupación por MMSI y las seis reglas de
  detección (distancia por haversine, velocidad implícita, giro y silencios).
- `sample_ais.csv` — 16 informes de 7 buques: uno normal y uno por cada
  tipo de anomalía.
- `test.sh` — compila el programa y comprueba que detecta exactamente una
  anomalía de cada tipo y ninguna en el buque normal.
