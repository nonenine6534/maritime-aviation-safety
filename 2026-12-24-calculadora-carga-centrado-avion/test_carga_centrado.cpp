// Pruebas automáticas de la calculadora de carga y centrado.
// Compilar y ejecutar:
//   g++ -std=c++17 -Wall -Wextra -o test_carga_centrado test_carga_centrado.cpp
//   ./test_carga_centrado
#include <cmath>
#include <iostream>
#include <vector>

#include "carga_centrado.h"

using namespace carga;

static int fallos = 0;
static int total = 0;

static void comprobar(bool condicion, const char* nombre) {
    ++total;
    if (!condicion) {
        ++fallos;
        std::cout << "FALLO: " << nombre << "\n";
    }
}

static bool cerca(double a, double b) { return std::fabs(a - b) < 1e-6; }

int main() {
    Avion avion{750.0, 1.05, 1080.0, 1180.0, 1120.0,
                0.95, 1.20, 0.75, 1.50};
    const double brazo_combustible = 1.20;

    std::vector<Elemento> normal = {
        {"Piloto y copiloto", 160.0, 0.95},
        {"Pasajeros traseros", 120.0, 1.85},
        {"Equipaje", 20.0, 2.40},
    };
    Resultado r = calcular(avion, normal, 120.0, 70.0, brazo_combustible);

    // Pesos: ZFW 1050, TOW 1170, LW 1100.
    comprobar(cerca(r.zfw.peso_kg, 1050.0), "ZFW de la carga normal");
    comprobar(cerca(r.tow.peso_kg, 1170.0), "TOW de la carga normal");
    comprobar(cerca(r.lw.peso_kg, 1100.0), "LW de la carga normal");

    // CG del TOW: momento 1353.5 kg·m / 1170 kg.
    comprobar(cerca(r.tow.momento_kg_m, 1353.5), "momento del TOW");
    comprobar(cerca(r.tow.cg_m(), 1353.5 / 1170.0), "CG del TOW");
    comprobar(cerca(r.tow.cg_porcentaje_mac(avion),
                    (1353.5 / 1170.0 - 0.75) / 1.50 * 100.0),
              "CG del TOW en % MAC");
    comprobar(r.seguro(), "la carga normal es segura");

    // Sobrecarga trasera: sobrepeso y CG trasero en los tres estados.
    std::vector<Elemento> pesada = {
        {"Piloto y copiloto", 160.0, 0.95},
        {"Pasajeros traseros", 180.0, 1.85},
        {"Equipaje", 80.0, 2.40},
    };
    Resultado r2 = calcular(avion, pesada, 120.0, 70.0, brazo_combustible);
    comprobar(!r2.seguro(), "la sobrecarga trasera no es segura");
    comprobar(r2.tow.cg_m() > avion.cg_max_m, "CG trasero detectado");
    comprobar(r2.problemas.size() == 6,
              "sobrepeso y CG trasero en ZFW, TOW y LW");

    // Solo piloto y mucho combustible delantero: CG demasiado delantero
    // no debe aparecer con estos brazos, pero sí si el vacío es delantero.
    Avion delantero = avion;
    delantero.brazo_vacio_m = 0.80;
    Resultado r3 = calcular(delantero, {{"Piloto", 80.0, 0.95}}, 50.0, 20.0,
                            brazo_combustible);
    comprobar(r3.zfw.cg_m() < delantero.cg_min_m, "CG delantero detectado");
    comprobar(!r3.seguro(), "CG delantero no es seguro");

    // Quemado mayor que el combustible a bordo.
    Resultado r4 = calcular(avion, normal, 50.0, 80.0, brazo_combustible);
    comprobar(!r4.seguro(), "quemado imposible detectado");

    // Peso negativo en un elemento.
    Resultado r5 = calcular(avion, {{"Equipaje", -5.0, 2.40}}, 100.0, 50.0,
                            brazo_combustible);
    comprobar(!r5.seguro(), "peso negativo detectado");

    // Desplazar carga hacia adelante corrige un CG trasero: tras mover
    // el peso calculado, el CG debe quedar justo en el límite.
    double mover = pesoADesplazar(r2.tow, avion.cg_max_m, 2.40, 0.95);
    comprobar(mover > 0.0, "hay peso que desplazar");
    Estado corregido = r2.tow;
    corregido.momento_kg_m += mover * (0.95 - 2.40);
    comprobar(cerca(corregido.cg_m(), avion.cg_max_m),
              "el desplazamiento lleva el CG al límite");
    comprobar(cerca(pesoADesplazar(r.tow, avion.cg_max_m, 2.40, 0.95), 0.0),
              "sin desplazamiento si el CG ya está dentro");

    std::cout << (total - fallos) << "/" << total << " pruebas superadas\n";
    return fallos == 0 ? 0 : 1;
}
