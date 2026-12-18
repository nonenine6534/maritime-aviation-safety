// Demo del monitor de estabilidad en aproximación.
// Compilar y ejecutar:  g++ -std=c++17 -Wall -o demo main.cpp && ./demo
#include <iostream>

#include "approach_monitor.hpp"

static void printCase(const char* name, const approach::Sample& s, bool imc) {
    const auto a = approach::evaluate(s, imc);
    std::cout << name << " (" << s.altitudeFt << " ft, " << (imc ? "IMC" : "VMC") << "): ";
    if (a.verdict == approach::Verdict::Stable) {
        std::cout << "ESTABILIZADA, continuar.\n";
    } else {
        std::cout << "NO ESTABILIZADA -> MOTOR Y AL AIRE\n";
        for (const auto& d : a.deviations) std::cout << "  - " << d << "\n";
    }
}

int main() {
    // Vref típica de un avión de pasillo único: 140 kt.
    const approach::Sample stable{1000, 0.3, -0.2, 148, 140, 750, 4, true, true, true};
    const approach::Sample fastAndHigh{1000, 1.8, 0.4, 172, 140, 1350, 6, true, true, false};
    const approach::Sample notConfigured{480, 0.2, 0.1, 145, 140, 700, 3, false, false, true};
    const approach::Sample stillHigh{2500, 2.0, 1.5, 190, 140, 1500, 20, false, false, false};

    printCase("Aproximación normal en la puerta", stable, true);
    printCase("Alto, rápido y bajando fuerte", fastAndHigh, true);
    printCase("Sin tren ni flaps a 480 ft (VMC)", notConfigured, false);
    printCase("Aún a 2500 ft (antes de la puerta)", stillHigh, true);
    return 0;
}
