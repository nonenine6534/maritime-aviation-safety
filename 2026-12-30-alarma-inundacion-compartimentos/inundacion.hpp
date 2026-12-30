// Alarma de inundación de compartimentos con estimación de escora tras avería.
//
// Modelo simplificado de práctica (NO es un cálculo de estabilidad aprobado):
// - Caudal de entrada por una vía de agua (orificio): Q = Cd * A * sqrt(2*g*h),
//   donde h es la altura del mar sobre el centro de la vía.
// - El nivel del compartimento sube según su superficie en planta; al subir el
//   nivel interior, la diferencia de carga baja y el caudal disminuye.
// - La escora se estima con el momento escorante del agua embarcada respecto
//   a la línea de crujía y la altura metacéntrica GM del buque:
//   tan(escora) = momento / (desplazamiento * GM).
// Sirve para entrenar la respuesta: detectar pronto, estimar cuánto tiempo
// queda hasta una escora crítica y decidir achique / taponamiento / abandono.
#pragma once

#include <algorithm>
#include <cmath>
#include <string>
#include <vector>

namespace inundacion {

constexpr double kGravedad = 9.81;        // m/s^2
constexpr double kDensidadMar = 1025.0;   // kg/m^3

struct Compartimento {
    std::string nombre;
    double superficie_m2;        // superficie en planta (aprox. constante)
    double altura_m;             // altura útil del compartimento
    double distancia_crujia_m;   // centro del agua a crujía (+ estribor, - babor)
    double nivel_m = 0.0;        // nivel actual de agua
    double area_via_m2 = 0.0;    // área de la vía de agua (0 = estanco)
    double profundidad_via_m = 0.0; // calado del centro de la vía bajo el mar

    double volumen_m3() const { return superficie_m2 * nivel_m; }
    double porcentaje() const {
        return altura_m > 0 ? 100.0 * nivel_m / altura_m : 0.0;
    }
};

struct Buque {
    double desplazamiento_t;  // toneladas
    double gm_m;              // altura metacéntrica transversal
    std::vector<Compartimento> compartimentos;
};

// Caudal instantáneo de entrada (m^3/s). Cd ~ 0.6 para una rotura irregular.
inline double caudal_entrada(const Compartimento& c, double cd = 0.6) {
    if (c.area_via_m2 <= 0.0) return 0.0;
    // Carga neta: el mar empuja con profundidad_via y el agua interior
    // ya embarcada se opone con su nivel sobre la vía.
    double carga = c.profundidad_via_m - c.nivel_m;
    if (carga <= 0.0) return 0.0;
    return cd * c.area_via_m2 * std::sqrt(2.0 * kGravedad * carga);
}

// Escora estimada en grados (+ a estribor) por el agua embarcada.
inline double escora_grados(const Buque& b) {
    double momento_t_m = 0.0;  // t·m
    for (const auto& c : b.compartimentos) {
        double masa_t = c.volumen_m3() * kDensidadMar / 1000.0;
        momento_t_m += masa_t * c.distancia_crujia_m;
    }
    double denominador = b.desplazamiento_t * b.gm_m;
    if (denominador <= 0.0) return 0.0;
    return std::atan(momento_t_m / denominador) * 180.0 / M_PI;
}

enum class NivelAlarma { Normal, Aviso, Alarma, Critico };

inline const char* nombre_alarma(NivelAlarma n) {
    switch (n) {
        case NivelAlarma::Normal: return "NORMAL";
        case NivelAlarma::Aviso: return "AVISO";
        case NivelAlarma::Alarma: return "ALARMA";
        case NivelAlarma::Critico: return "CRITICO";
    }
    return "?";
}

// Clasifica el estado: manda lo peor entre nivel de cada compartimento
// y escora total. Umbrales de práctica inspirados en criterios SOLAS de
// escora tras avería (7° es un límite clásico de equilibrio final).
inline NivelAlarma evaluar(const Buque& b) {
    NivelAlarma peor = NivelAlarma::Normal;
    auto subir = [&](NivelAlarma n) { if (n > peor) peor = n; };
    for (const auto& c : b.compartimentos) {
        double p = c.porcentaje();
        if (p >= 80.0) subir(NivelAlarma::Critico);
        else if (p >= 50.0) subir(NivelAlarma::Alarma);
        else if (p >= 15.0) subir(NivelAlarma::Aviso);
    }
    double e = std::fabs(escora_grados(b));
    if (e >= 12.0) subir(NivelAlarma::Critico);
    else if (e >= 7.0) subir(NivelAlarma::Alarma);
    else if (e >= 3.0) subir(NivelAlarma::Aviso);
    return peor;
}

struct ResultadoSimulacion {
    double segundos_hasta_critico = -1.0;  // -1 = no llega en el horizonte
    double escora_final_grados = 0.0;
    NivelAlarma alarma_final = NivelAlarma::Normal;
};

// Simula la inundación paso a paso (dt en segundos) sin achique, para
// estimar el tiempo disponible antes del estado crítico.
inline ResultadoSimulacion simular(Buque b, double horizonte_s, double dt_s = 5.0) {
    ResultadoSimulacion r;
    for (double t = 0.0; t <= horizonte_s; t += dt_s) {
        if (evaluar(b) == NivelAlarma::Critico && r.segundos_hasta_critico < 0.0) {
            r.segundos_hasta_critico = t;
            break;
        }
        for (auto& c : b.compartimentos) {
            double q = caudal_entrada(c);
            c.nivel_m = std::min(c.altura_m,
                                 c.nivel_m + q * dt_s / c.superficie_m2);
        }
    }
    r.escora_final_grados = escora_grados(b);
    r.alarma_final = evaluar(b);
    return r;
}

}  // namespace inundacion
