// Monitor de estabilidad en aproximación (stabilized approach monitor).
//
// Una aproximación no estabilizada es una de las causas más frecuentes de
// salidas de pista y aterrizajes duros. La práctica recomendada (IATA/FAA)
// exige que, al llegar a una "puerta" de altura (1 000 ft en IMC, 500 ft en
// VMC), el avión esté en la trayectoria correcta, a la velocidad correcta,
// configurado para aterrizar y con una tasa de descenso normal; si no, se
// hace motor y al aire (go-around).
//
// Este módulo evalúa una muestra de vuelo contra esos criterios y devuelve
// la lista de desviaciones. Es un proyecto educativo, no un sistema
// certificado de aviónica.
#pragma once

#include <cmath>
#include <string>
#include <vector>

namespace approach {

// Una muestra instantánea del estado del avión en aproximación final.
struct Sample {
    double altitudeFt;       // altura sobre el umbral de pista (ft)
    double glidepathDots;    // desviación de senda de planeo (puntos, + = alto)
    double localizerDots;    // desviación de localizador (puntos, + = derecha)
    double airspeedKt;       // velocidad indicada (nudos)
    double vrefKt;           // velocidad de referencia de aterrizaje (nudos)
    double sinkRateFpm;      // tasa de descenso (ft/min, positiva = bajando)
    double bankDeg;          // alabeo (grados, signo = lado)
    bool gearDown;           // tren abajo y bloqueado
    bool landingFlaps;       // flaps en posición de aterrizaje
    bool thrustStable;       // empuje estable (no en ralentí ni oscilando)
};

struct Limits {
    double maxGlidepathDots = 1.0;   // ±1 punto de senda
    double maxLocalizerDots = 1.0;   // ±1 punto de localizador
    double minSpeedMarginKt = 0.0;   // nunca por debajo de Vref
    double maxSpeedMarginKt = 20.0;  // ni más de Vref + 20
    double maxSinkRateFpm = 1000.0;  // descenso máximo en la puerta
    double maxBankDeg = 15.0;        // alabeo máximo en final
};

enum class Verdict { Stable, Unstable };

struct Assessment {
    Verdict verdict;
    std::vector<std::string> deviations;  // vacío si está estabilizada
    bool goAroundRecommended() const { return verdict == Verdict::Unstable; }
};

// Altura de la puerta según condiciones: 1 000 ft IMC, 500 ft VMC.
inline double gateAltitudeFt(bool instrumentConditions) {
    return instrumentConditions ? 1000.0 : 500.0;
}

// Evalúa una muestra. Solo tiene sentido en la puerta o por debajo de ella;
// por encima se devuelve Stable sin desviaciones (aún hay tiempo de corregir).
inline Assessment evaluate(const Sample& s, bool instrumentConditions,
                           const Limits& limits = Limits{}) {
    Assessment result{Verdict::Stable, {}};

    if (s.altitudeFt > gateAltitudeFt(instrumentConditions)) {
        return result;  // todavía no se exige estabilización completa
    }

    if (std::abs(s.glidepathDots) > limits.maxGlidepathDots) {
        result.deviations.push_back(s.glidepathDots > 0
            ? "Senda de planeo: alto (>" + std::to_string(limits.maxGlidepathDots) + " punto)"
            : "Senda de planeo: bajo (>" + std::to_string(limits.maxGlidepathDots) + " punto)");
    }
    if (std::abs(s.localizerDots) > limits.maxLocalizerDots) {
        result.deviations.push_back("Localizador fuera de ±1 punto");
    }

    const double speedMargin = s.airspeedKt - s.vrefKt;
    if (speedMargin < limits.minSpeedMarginKt) {
        result.deviations.push_back("Velocidad por debajo de Vref (riesgo de pérdida)");
    } else if (speedMargin > limits.maxSpeedMarginKt) {
        result.deviations.push_back("Velocidad mayor que Vref+20 (energía excesiva)");
    }

    if (s.sinkRateFpm > limits.maxSinkRateFpm) {
        result.deviations.push_back("Tasa de descenso mayor de 1000 ft/min");
    }
    if (std::abs(s.bankDeg) > limits.maxBankDeg) {
        result.deviations.push_back("Alabeo excesivo en final");
    }
    if (!s.gearDown) {
        result.deviations.push_back("Tren de aterrizaje no desplegado");
    }
    if (!s.landingFlaps) {
        result.deviations.push_back("Flaps no están en posición de aterrizaje");
    }
    if (!s.thrustStable) {
        result.deviations.push_back("Empuje no estabilizado");
    }

    if (!result.deviations.empty()) {
        result.verdict = Verdict::Unstable;
    }
    return result;
}

// Evalúa una secuencia de muestras (p. ej. de un registrador de vuelo) y
// devuelve el índice de la primera muestra inestable en/bajo la puerta,
// o -1 si toda la aproximación fue estabilizada.
inline int firstUnstableIndex(const std::vector<Sample>& samples,
                              bool instrumentConditions,
                              const Limits& limits = Limits{}) {
    for (std::size_t i = 0; i < samples.size(); ++i) {
        if (evaluate(samples[i], instrumentConditions, limits).goAroundRecommended()) {
            return static_cast<int>(i);
        }
    }
    return -1;
}

}  // namespace approach
