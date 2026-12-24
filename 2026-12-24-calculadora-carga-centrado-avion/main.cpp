// Demo de la calculadora de carga y centrado con datos de ejemplo.
// Los límites son de un avión ligero genérico de práctica, NO de un
// modelo real: en uso real deben salir del manual de vuelo.
#include <iomanip>
#include <iostream>
#include <vector>

#include "carga_centrado.h"

using namespace carga;

static void mostrar(const char* titulo, const Avion& avion,
                    const Resultado& r) {
    std::cout << titulo << "\n";
    auto linea = [&](const char* nombre, const Estado& e, double maximo) {
        std::cout << "  " << nombre << ": " << std::fixed
                  << std::setprecision(1) << e.peso_kg << " kg (máx. "
                  << maximo << "), CG " << std::setprecision(3) << e.cg_m()
                  << " m (" << std::setprecision(1)
                  << e.cg_porcentaje_mac(avion) << " % MAC)\n";
    };
    linea("ZFW", r.zfw, avion.mzfw_kg);
    linea("TOW", r.tow, avion.mtow_kg);
    linea("LW ", r.lw, avion.mlw_kg);
    if (r.seguro()) {
        std::cout << "  Resultado: CARGA SEGURA\n\n";
    } else {
        std::cout << "  Resultado: NO DESPEGAR\n";
        for (const std::string& p : r.problemas) {
            std::cout << "    - " << p << "\n";
        }
        std::cout << "\n";
    }
}

int main() {
    // Avión ligero genérico de ejemplo.
    Avion avion{750.0, 1.05,   // peso y brazo en vacío
                1080.0,        // MZFW
                1180.0,        // MTOW
                1120.0,        // MLW
                0.95, 1.20,    // límites del CG (delantero/trasero)
                0.75, 1.50};   // LEMAC y MAC

    const double brazo_combustible = 1.20;

    // Caso 1: vuelo normal con cuatro ocupantes y poco equipaje.
    std::vector<Elemento> normal = {
        {"Piloto y copiloto", 160.0, 0.95},
        {"Pasajeros traseros", 120.0, 1.85},
        {"Equipaje", 20.0, 2.40},
    };
    mostrar("Caso 1: carga normal", avion,
            calcular(avion, normal, 120.0, 70.0, brazo_combustible));

    // Caso 2: pasajeros pesados y mucho equipaje atrás: sobrepeso y
    // CG trasero, la combinación que vuelve el avión inestable.
    std::vector<Elemento> pesada = {
        {"Piloto y copiloto", 160.0, 0.95},
        {"Pasajeros traseros", 180.0, 1.85},
        {"Equipaje", 80.0, 2.40},
    };
    Resultado r2 = calcular(avion, pesada, 120.0, 70.0, brazo_combustible);
    mostrar("Caso 2: sobrecarga trasera", avion, r2);

    double mover = pesoADesplazar(r2.tow, avion.cg_max_m, 2.40, 0.95);
    std::cout << "Para llevar el CG del despegue al límite trasero habría "
                 "que mover "
              << std::fixed << std::setprecision(1) << mover
              << " kg del compartimento de equipaje (2.40 m) a los "
                 "asientos delanteros (0.95 m), y aun así seguiría el "
                 "sobrepeso: hay que dejar carga en tierra.\n";
    return 0;
}
