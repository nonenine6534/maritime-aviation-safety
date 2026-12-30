// Demo: vía de agua en un tanque lateral de estribor tras una colisión.
#include <cstdio>
#include "inundacion.hpp"

using namespace inundacion;

int main() {
    Buque b{12000.0, 1.4, {
        // nombre, superficie, altura, distancia a crujía, nivel, área vía, profundidad vía
        {"Tanque lateral estribor", 120.0, 6.0, 7.5, 0.4, 0.05, 4.0},
        {"Bodega 2",                400.0, 8.0, 0.0, 0.0, 0.0,  0.0},
        {"Sala de máquinas",        250.0, 7.0, 0.0, 0.1, 0.0,  0.0},
    }};

    std::printf("== Alarma de inundacion de compartimentos ==\n");
    for (const auto& c : b.compartimentos) {
        std::printf("%-26s nivel %.2f m (%4.1f%%)  caudal %.3f m3/s\n",
                    c.nombre.c_str(), c.nivel_m, c.porcentaje(),
                    caudal_entrada(c));
    }
    std::printf("Escora estimada: %.2f grados | Estado: %s\n",
                escora_grados(b), nombre_alarma(evaluar(b)));

    auto r = simular(b, 3600.0);  // una hora sin achique
    if (r.segundos_hasta_critico >= 0.0) {
        std::printf("Sin achique: estado CRITICO en %.0f min (escora final %.2f grados)\n",
                    r.segundos_hasta_critico / 60.0, r.escora_final_grados);
    } else {
        std::printf("Sin achique: no llega a CRITICO en 60 min (escora final %.2f grados, %s)\n",
                    r.escora_final_grados, nombre_alarma(r.alarma_final));
    }
    std::printf("Accion: achicar el tanque, taponar la via y preparar contra-inundacion.\n");
    return 0;
}
