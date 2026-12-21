// Pruebas automaticas del detector de aguas someras (sin framework).
#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

#include "aguas_someras.h"

using sonda::Lectura;
using sonda::Nivel;

static bool cerca(double a, double b, double eps = 1e-6) {
    return std::abs(a - b) < eps;
}

int main() {
    int ok = 0;
    auto check = [&](bool cond, const char* msg) {
        assert(cond && msg);
        ++ok;
        std::cout << "ok - " << msg << "\n";
    };

    // Clasificacion por UKC (margen 1 m).
    check(sonda::clasificar_ukc(3.0, 1.0) == Nivel::Seguro, "UKC amplio es SEGURO");
    check(sonda::clasificar_ukc(1.5, 1.0) == Nivel::Precaucion, "UKC < 2*margen es PRECAUCION");
    check(sonda::clasificar_ukc(0.5, 1.0) == Nivel::Critico, "UKC < margen es CRITICO");
    check(sonda::clasificar_ukc(0.0, 1.0) == Nivel::Varada, "UKC 0 es VARADA");
    check(sonda::clasificar_ukc(-0.3, 1.0) == Nivel::Varada, "UKC negativo es VARADA");

    // Tendencia: fondo que sube 1 m por minuto.
    std::vector<Lectura> somerizando = {{0, 15}, {1, 14}, {2, 13}, {3, 12}};
    check(cerca(sonda::tendencia(somerizando), -1.0), "tendencia -1 m/min al somerizar");

    // Tendencia nula con una sola lectura.
    check(cerca(sonda::tendencia({{0, 10}}), 0.0), "una lectura, tendencia 0");

    // Analisis: calado 6,5, margen 1 -> critica a 7,5 m. A 12 m bajando
    // 1 m/min quedan 4,5 min: aviso anticipado PRECAUCION pese a UKC 5,5.
    auto r = sonda::analizar(somerizando, 6.5, 1.0);
    check(cerca(r.ukc_m, 5.5), "UKC = profundidad - calado");
    check(cerca(r.minutos_a_critico, 4.5), "minutos a profundidad critica");
    check(r.nivel == Nivel::Precaucion, "aviso anticipado dentro del horizonte");

    // Aguas profundas y estables: sin aviso.
    std::vector<Lectura> profundo = {{0, 40}, {1, 40.2}, {2, 39.9}, {3, 40.1}};
    r = sonda::analizar(profundo, 6.5, 1.0);
    check(r.nivel == Nivel::Seguro, "aguas profundas estables: SEGURO");
    check(r.minutos_a_critico < 0, "sin acercamiento a critico");

    // Ya por debajo del margen: CRITICO y 0 minutos.
    r = sonda::analizar({{0, 9}, {1, 7.0}}, 6.5, 1.0);
    check(r.nivel == Nivel::Critico, "UKC 0,5 con margen 1: CRITICO");
    check(cerca(r.minutos_a_critico, 0.0), "ya en zona critica: 0 minutos");

    // Entradas invalidas lanzan excepcion.
    bool lanzo = false;
    try { sonda::analizar({}, 6.5, 1.0); } catch (const std::invalid_argument&) { lanzo = true; }
    check(lanzo, "sin lecturas lanza invalid_argument");

    lanzo = false;
    try { sonda::analizar({{0, 10}}, 0, 1.0); } catch (const std::invalid_argument&) { lanzo = true; }
    check(lanzo, "calado 0 lanza invalid_argument");

    std::cout << "\n" << ok << " comprobaciones superadas.\n";
    return 0;
}
