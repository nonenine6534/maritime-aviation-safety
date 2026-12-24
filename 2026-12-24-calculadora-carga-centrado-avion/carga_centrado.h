// Calculadora de carga y centrado (weight & balance) de avión.
//
// Comprueba, antes del despegue, que el avión no supere sus pesos
// máximos y que el centro de gravedad (CG) quede dentro de los límites
// delantero y trasero en tres momentos del vuelo:
//   - ZFW: peso sin combustible (zero fuel weight)
//   - TOW: peso al despegue (take-off weight)
//   - LW : peso al aterrizaje (landing weight), tras quemar combustible
//
// Un CG demasiado trasero vuelve el avión inestable y puede impedir
// recuperarlo de una pérdida; un CG demasiado delantero exige fuerzas
// excesivas en el mando de profundidad. El sobrepeso alarga la carrera
// de despegue y reduce el régimen de ascenso.
//
// Herramienta educativa de prevención: los límites deben salir siempre
// del manual de vuelo (POH/AFM) del avión concreto.
#pragma once

#include <cmath>
#include <string>
#include <vector>

namespace carga {

// Un elemento de carga: ocupantes, equipaje, etc.
// brazo_m es la distancia desde el datum (referencia) en metros.
struct Elemento {
    std::string nombre;
    double peso_kg;
    double brazo_m;

    double momento() const { return peso_kg * brazo_m; }  // kg·m
};

// Límites y datos básicos de un avión (del manual de vuelo).
struct Avion {
    double peso_vacio_kg;   // peso en vacío equipado
    double brazo_vacio_m;   // brazo del peso en vacío
    double mzfw_kg;         // peso máximo sin combustible
    double mtow_kg;         // peso máximo al despegue
    double mlw_kg;          // peso máximo al aterrizaje
    double cg_min_m;        // límite delantero del CG (brazo mínimo)
    double cg_max_m;        // límite trasero del CG (brazo máximo)
    double lemac_m;         // borde de ataque de la cuerda media (MAC)
    double mac_m;           // longitud de la cuerda media aerodinámica
};

// Resultado de un estado de carga (ZFW, TOW o LW).
struct Estado {
    double peso_kg = 0.0;
    double momento_kg_m = 0.0;

    double cg_m() const {
        return peso_kg > 0.0 ? momento_kg_m / peso_kg : 0.0;
    }
    // Posición del CG como porcentaje de la MAC, forma habitual de
    // expresar el centrado en aviación comercial.
    double cg_porcentaje_mac(const Avion& avion) const {
        return (cg_m() - avion.lemac_m) / avion.mac_m * 100.0;
    }
};

struct Resultado {
    Estado zfw;  // sin combustible
    Estado tow;  // al despegue
    Estado lw;   // al aterrizaje
    std::vector<std::string> problemas;  // vacío = carga segura

    bool seguro() const { return problemas.empty(); }
};

inline std::string numero(double valor) {
    // Formatea con un decimal sin arrastrar <iomanip> al encabezado.
    double redondeado = std::round(valor * 10.0) / 10.0;
    std::string texto = std::to_string(redondeado);
    return texto.substr(0, texto.find('.') + 2);
}

inline void comprobarEstado(const Avion& avion, const Estado& estado,
                            double peso_maximo, const std::string& nombre,
                            std::vector<std::string>& problemas) {
    if (estado.peso_kg > peso_maximo) {
        problemas.push_back(nombre + " supera el peso máximo: " +
                            numero(estado.peso_kg) + " kg > " +
                            numero(peso_maximo) + " kg");
    }
    if (estado.cg_m() < avion.cg_min_m) {
        problemas.push_back(nombre + " con CG demasiado delantero: " +
                            numero(estado.cg_m() * 100.0) + " cm < " +
                            numero(avion.cg_min_m * 100.0) + " cm");
    }
    if (estado.cg_m() > avion.cg_max_m) {
        problemas.push_back(nombre + " con CG demasiado trasero: " +
                            numero(estado.cg_m() * 100.0) + " cm > " +
                            numero(avion.cg_max_m * 100.0) + " cm");
    }
}

// Calcula ZFW, TOW y LW y valida pesos y centrado en los tres estados.
// combustible_kg: combustible al despegue; quemado_kg: consumo previsto
// hasta el aterrizaje; brazo_combustible_m: brazo de los tanques.
inline Resultado calcular(const Avion& avion,
                          const std::vector<Elemento>& carga_util,
                          double combustible_kg, double quemado_kg,
                          double brazo_combustible_m) {
    Resultado r;

    for (const Elemento& e : carga_util) {
        if (e.peso_kg < 0.0) {
            r.problemas.push_back("Peso negativo en " + e.nombre);
        }
    }
    if (combustible_kg < 0.0 || quemado_kg < 0.0) {
        r.problemas.push_back("Combustible o quemado negativo");
    }
    if (quemado_kg > combustible_kg) {
        r.problemas.push_back(
            "El quemado previsto supera el combustible a bordo");
    }

    // ZFW = avión vacío + carga útil (sin combustible).
    r.zfw.peso_kg = avion.peso_vacio_kg;
    r.zfw.momento_kg_m = avion.peso_vacio_kg * avion.brazo_vacio_m;
    for (const Elemento& e : carga_util) {
        r.zfw.peso_kg += e.peso_kg;
        r.zfw.momento_kg_m += e.momento();
    }

    // TOW = ZFW + combustible al despegue.
    r.tow.peso_kg = r.zfw.peso_kg + combustible_kg;
    r.tow.momento_kg_m =
        r.zfw.momento_kg_m + combustible_kg * brazo_combustible_m;

    // LW = TOW - combustible quemado en el vuelo.
    r.lw.peso_kg = r.tow.peso_kg - quemado_kg;
    r.lw.momento_kg_m =
        r.tow.momento_kg_m - quemado_kg * brazo_combustible_m;

    comprobarEstado(avion, r.zfw, avion.mzfw_kg, "ZFW", r.problemas);
    comprobarEstado(avion, r.tow, avion.mtow_kg, "TOW", r.problemas);
    comprobarEstado(avion, r.lw, avion.mlw_kg, "LW", r.problemas);
    return r;
}

// Cuántos kg habría que desplazar desde un brazo a otro (p. ej. mover
// equipaje de un compartimento trasero a uno delantero) para llevar el
// CG de un estado justo hasta el límite indicado. Devuelve 0 si el CG
// ya está dentro o si el desplazamiento no ayuda.
inline double pesoADesplazar(const Estado& estado, double cg_objetivo_m,
                             double brazo_origen_m, double brazo_destino_m) {
    double momento_objetivo = cg_objetivo_m * estado.peso_kg;
    double delta_momento = momento_objetivo - estado.momento_kg_m;
    double delta_brazo = brazo_destino_m - brazo_origen_m;
    if (delta_brazo == 0.0) return 0.0;
    double peso = delta_momento / delta_brazo;
    return peso > 0.0 ? peso : 0.0;
}

}  // namespace carga
