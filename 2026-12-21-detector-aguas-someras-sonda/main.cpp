// Demo: un buque de 6,5 m de calado se acerca a un banco de arena.
// La ecosonda registra la profundidad cada minuto y el detector avisa
// antes de que el resguardo bajo la quilla se vuelva peligroso.
#include <iomanip>
#include <iostream>
#include <vector>

#include "aguas_someras.h"

int main() {
    const double calado = 6.5;   // m
    const double margen = 1.0;   // m de resguardo minimo deseado

    // Profundidades medidas (m), una por minuto, acercandose al banco.
    const std::vector<double> profundidades = {
        18.0, 16.5, 15.2, 13.8, 12.4, 11.1, 9.9, 8.8, 7.9, 7.2
    };

    std::vector<sonda::Lectura> lecturas;
    std::cout << std::fixed << std::setprecision(2);
    std::cout << "Calado " << calado << " m, margen de seguridad " << margen << " m\n\n";
    std::cout << "min  prof(m)  UKC(m)  tend(m/min)  min_a_critico  nivel\n";

    for (std::size_t i = 0; i < profundidades.size(); ++i) {
        lecturas.push_back({static_cast<double>(i), profundidades[i]});
        const auto r = sonda::analizar(lecturas, calado, margen);
        std::cout << std::setw(3) << i << "  "
                  << std::setw(7) << profundidades[i] << "  "
                  << std::setw(6) << r.ukc_m << "  "
                  << std::setw(11) << r.tendencia_m_min << "  ";
        if (r.minutos_a_critico < 0) std::cout << std::setw(13) << "-";
        else std::cout << std::setw(13) << r.minutos_a_critico;
        std::cout << "  " << sonda::nombre(r.nivel) << "\n";
    }

    std::cout << "\nLectura: el aviso pasa a PRECAUCION mucho antes de llegar al\n"
                 "margen critico, dando tiempo a reducir velocidad o virar.\n";
    return 0;
}
