// Detector de aguas someras por sonda (ecosonda).
//
// Ayuda a evitar la varada: a partir de las lecturas de profundidad de la
// ecosonda, el calado del buque y un margen de seguridad, calcula el
// resguardo bajo la quilla (UKC, under-keel clearance), detecta si el
// fondo se está haciendo más somero (tendencia) y estima en cuántos
// minutos se alcanzaría la profundidad crítica si se mantiene el rumbo.
#pragma once

#include <cmath>
#include <stdexcept>
#include <string>
#include <vector>

namespace sonda {

// Una lectura de la ecosonda: tiempo en minutos y profundidad en metros
// (desde la superficie hasta el fondo, ya corregida por la marea).
struct Lectura {
    double minuto;
    double profundidad_m;
};

enum class Nivel { Seguro, Precaucion, Critico, Varada };

inline std::string nombre(Nivel n) {
    switch (n) {
        case Nivel::Seguro:     return "SEGURO";
        case Nivel::Precaucion: return "PRECAUCION";
        case Nivel::Critico:    return "CRITICO";
        case Nivel::Varada:     return "VARADA";
    }
    return "?";
}

struct Resultado {
    double ukc_m;                 // resguardo bajo la quilla actual
    double tendencia_m_min;       // pendiente de la profundidad (negativa = somerizando)
    double minutos_a_critico;     // -1 si no se acerca a la profundidad critica
    Nivel nivel;
};

// Clasifica solo por el resguardo bajo la quilla.
inline Nivel clasificar_ukc(double ukc_m, double margen_m) {
    if (ukc_m <= 0.0) return Nivel::Varada;
    if (ukc_m < margen_m) return Nivel::Critico;
    if (ukc_m < 2.0 * margen_m) return Nivel::Precaucion;
    return Nivel::Seguro;
}

// Pendiente (m/min) de la profundidad por regresion lineal simple.
// Devuelve 0 si hay menos de dos lecturas o todas son del mismo instante.
inline double tendencia(const std::vector<Lectura>& lecturas) {
    if (lecturas.size() < 2) return 0.0;
    double sx = 0, sy = 0, sxx = 0, sxy = 0;
    const double n = static_cast<double>(lecturas.size());
    for (const auto& l : lecturas) {
        sx += l.minuto;
        sy += l.profundidad_m;
        sxx += l.minuto * l.minuto;
        sxy += l.minuto * l.profundidad_m;
    }
    const double den = n * sxx - sx * sx;
    if (std::abs(den) < 1e-12) return 0.0;
    return (n * sxy - sx * sy) / den;
}

// Analisis completo. calado_m: calado del buque. margen_m: resguardo
// minimo deseado bajo la quilla. horizonte_min: si la profundidad critica
// se alcanzaria dentro de este horizonte, se eleva la alerta a PRECAUCION
// aunque el UKC actual todavia sea comodo.
inline Resultado analizar(const std::vector<Lectura>& lecturas,
                          double calado_m, double margen_m,
                          double horizonte_min = 10.0) {
    if (lecturas.empty()) throw std::invalid_argument("sin lecturas de sonda");
    if (calado_m <= 0) throw std::invalid_argument("calado debe ser positivo");
    if (margen_m < 0) throw std::invalid_argument("margen no puede ser negativo");
    for (const auto& l : lecturas) {
        if (l.profundidad_m < 0) throw std::invalid_argument("profundidad negativa");
    }

    const double profundidad = lecturas.back().profundidad_m;
    const double ukc = profundidad - calado_m;
    const double pend = tendencia(lecturas);

    // Profundidad a la que el UKC iguala el margen de seguridad.
    const double profundidad_critica = calado_m + margen_m;
    double minutos = -1.0;
    if (pend < -1e-9 && profundidad > profundidad_critica) {
        minutos = (profundidad - profundidad_critica) / (-pend);
    } else if (profundidad <= profundidad_critica) {
        minutos = 0.0;
    }

    Nivel nivel = clasificar_ukc(ukc, margen_m);
    // Aviso anticipado: aunque hoy sobre agua, el fondo sube rapido.
    if (nivel == Nivel::Seguro && minutos >= 0 && minutos <= horizonte_min) {
        nivel = Nivel::Precaucion;
    }
    return {ukc, pend, minutos, nivel};
}

}  // namespace sonda
