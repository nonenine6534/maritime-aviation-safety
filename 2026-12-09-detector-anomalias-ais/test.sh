#!/bin/bash
# Pruebas automáticas del detector de anomalías AIS.
# Compila el programa, lo ejecuta con los datos de ejemplo y comprueba
# que detecta exactamente una anomalía de cada tipo (6 en total) y que
# el buque normal (MMSI 636019001) no genera ninguna.
set -e
cd "$(dirname "$0")"

g++ -std=c++17 -Wall -Wextra -O2 -o ais_anomaly ais_anomaly.cpp
./ais_anomaly sample_ais.csv > salida.txt
cat salida.txt

fallos=0
comprobar() { # tipo, esperadas
    n=$(grep -c "^\[$1\]" salida.txt || true)
    if [ "$n" != "$2" ]; then
        echo "FALLO: $1 esperadas $2, encontradas $n"
        fallos=1
    else
        echo "OK: $1 = $n"
    fi
}

comprobar POSICION_INVALIDA 1
comprobar VELOCIDAD_IMPOSIBLE 1
comprobar SALTO_POSICION 1
comprobar RUMBO_BRUSCO 1
comprobar SILENCIO_AIS 1
comprobar MMSI_DUPLICADO 1

total=$(grep -c "^\[" salida.txt || true)
[ "$total" = "6" ] || { echo "FALLO: total esperado 6, encontrado $total"; fallos=1; }

if grep -q "636019001" salida.txt; then
    echo "FALLO: el buque normal 636019001 no debería generar anomalías"
    fallos=1
else
    echo "OK: el buque normal no genera anomalías"
fi

# El buque normal, analizado solo, no debe dar ninguna anomalía.
grep "^636019001" sample_ais.csv > solo_normal.csv
./ais_anomaly solo_normal.csv > salida_normal.txt
if grep -q "0 anomalías" salida_normal.txt; then
    echo "OK: pista normal aislada, 0 anomalías"
else
    echo "FALLO: pista normal aislada debería dar 0 anomalías"
    cat salida_normal.txt
    fallos=1
fi

[ "$fallos" = "0" ] && echo "TODAS LAS PRUEBAS PASARON" || { echo "HAY FALLOS"; exit 1; }
