// Pruebas automáticas (assert). Compilar y ejecutar: ver README.
#include <cassert>
#include <cmath>
#include <cstdio>
#include "inundacion.hpp"

using namespace inundacion;

static bool cerca(double a, double b, double tol = 1e-6) {
    return std::fabs(a - b) <= tol;
}

int main() {
    // 1) Compartimento estanco: sin caudal.
    Compartimento seco{"Seco", 100.0, 5.0, 3.0, 0.0, 0.0, 4.0};
    assert(caudal_entrada(seco) == 0.0);

    // 2) Caudal por orificio: Q = 0.6 * 0.05 * sqrt(2*9.81*4) ≈ 0.266 m3/s.
    Compartimento via{"Via", 120.0, 6.0, 7.5, 0.0, 0.05, 4.0};
    assert(cerca(caudal_entrada(via), 0.6 * 0.05 * std::sqrt(2 * 9.81 * 4.0), 1e-9));

    // 3) Nivel interior igual a la carga: el caudal se detiene.
    via.nivel_m = 4.0;
    assert(caudal_entrada(via) == 0.0);

    // 4) Escora nula sin agua y positiva con agua a estribor.
    Buque b{12000.0, 1.4, {{"Tanque", 120.0, 6.0, 7.5, 0.0, 0.0, 0.0}}};
    assert(cerca(escora_grados(b), 0.0));
    b.compartimentos[0].nivel_m = 3.0;  // 360 m3 a 7.5 m de crujía
    assert(escora_grados(b) > 5.0 && escora_grados(b) < 12.0);

    // 5) Agua a babor escora a babor (signo negativo).
    b.compartimentos[0].distancia_crujia_m = -7.5;
    assert(escora_grados(b) < 0.0);

    // 6) Alarma por nivel: 90% de un compartimento = CRITICO.
    Buque c{12000.0, 1.4, {{"Bodega", 400.0, 8.0, 0.0, 7.2, 0.0, 0.0}}};
    assert(evaluar(c) == NivelAlarma::Critico);

    // 7) Buque seco y adrizado = NORMAL.
    Buque d{12000.0, 1.4, {{"Bodega", 400.0, 8.0, 0.0, 0.0, 0.0, 0.0}}};
    assert(evaluar(d) == NivelAlarma::Normal);

    // 8) Simulación: vía grande lleva a CRITICO; sin vía, nunca.
    Buque e{12000.0, 1.4, {{"Tanque", 120.0, 6.0, 7.5, 0.0, 0.20, 5.0}}};
    auto r = simular(e, 7200.0);
    assert(r.segundos_hasta_critico > 0.0);
    Buque f{12000.0, 1.4, {{"Tanque", 120.0, 6.0, 7.5, 0.0, 0.0, 5.0}}};
    assert(simular(f, 7200.0).segundos_hasta_critico < 0.0);

    std::printf("8 pruebas OK\n");
    return 0;
}
