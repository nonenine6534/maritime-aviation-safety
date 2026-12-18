// Pruebas del monitor de estabilidad en aproximación (sin framework).
// Compilar y ejecutar:
//   g++ -std=c++17 -Wall -o test_approach_monitor test_approach_monitor.cpp
//   ./test_approach_monitor
#include <cassert>
#include <iostream>
#include <vector>

#include "approach_monitor.hpp"

using namespace approach;

static Sample base() {
    // Muestra estabilizada en la puerta IMC (1000 ft), Vref 140 kt.
    return Sample{1000, 0.0, 0.0, 145, 140, 750, 0, true, true, true};
}

static int passed = 0;
#define CHECK(cond) do { assert(cond); ++passed; } while (0)

int main() {
    // Puerta según condiciones.
    CHECK(gateAltitudeFt(true) == 1000.0);
    CHECK(gateAltitudeFt(false) == 500.0);

    // Muestra ideal: estabilizada, sin desviaciones.
    {
        auto a = evaluate(base(), true);
        CHECK(a.verdict == Verdict::Stable);
        CHECK(a.deviations.empty());
        CHECK(!a.goAroundRecommended());
    }

    // Por encima de la puerta no se exige estabilización.
    {
        Sample s = base();
        s.altitudeFt = 2500; s.airspeedKt = 200; s.gearDown = false;
        CHECK(evaluate(s, true).verdict == Verdict::Stable);
    }

    // En VMC la puerta es 500 ft: a 800 ft aún no se juzga, a 500 sí.
    {
        Sample s = base();
        s.airspeedKt = 180;
        s.altitudeFt = 800;
        CHECK(evaluate(s, false).verdict == Verdict::Stable);
        s.altitudeFt = 500;
        CHECK(evaluate(s, false).verdict == Verdict::Unstable);
    }

    // Velocidad: límites Vref .. Vref+20 inclusive.
    {
        Sample s = base();
        s.airspeedKt = 140; CHECK(evaluate(s, true).verdict == Verdict::Stable);
        s.airspeedKt = 160; CHECK(evaluate(s, true).verdict == Verdict::Stable);
        s.airspeedKt = 139; CHECK(evaluate(s, true).verdict == Verdict::Unstable);
        s.airspeedKt = 161; CHECK(evaluate(s, true).verdict == Verdict::Unstable);
    }

    // Senda/localizador: ±1 punto inclusive.
    {
        Sample s = base();
        s.glidepathDots = 1.0;  CHECK(evaluate(s, true).verdict == Verdict::Stable);
        s.glidepathDots = 1.1;  CHECK(evaluate(s, true).verdict == Verdict::Unstable);
        s = base();
        s.localizerDots = -1.0; CHECK(evaluate(s, true).verdict == Verdict::Stable);
        s.localizerDots = -1.1; CHECK(evaluate(s, true).verdict == Verdict::Unstable);
    }

    // Descenso y alabeo en el límite.
    {
        Sample s = base();
        s.sinkRateFpm = 1000; CHECK(evaluate(s, true).verdict == Verdict::Stable);
        s.sinkRateFpm = 1001; CHECK(evaluate(s, true).verdict == Verdict::Unstable);
        s = base();
        s.bankDeg = 15;  CHECK(evaluate(s, true).verdict == Verdict::Stable);
        s.bankDeg = -16; CHECK(evaluate(s, true).verdict == Verdict::Unstable);
    }

    // Configuración: tren, flaps y empuje son obligatorios.
    {
        Sample s = base(); s.gearDown = false;
        auto a = evaluate(s, true);
        CHECK(a.verdict == Verdict::Unstable && a.deviations.size() == 1);
        s = base(); s.landingFlaps = false;
        CHECK(evaluate(s, true).verdict == Verdict::Unstable);
        s = base(); s.thrustStable = false;
        CHECK(evaluate(s, true).verdict == Verdict::Unstable);
    }

    // Varias desviaciones se acumulan todas.
    {
        Sample s = base();
        s.airspeedKt = 175; s.sinkRateFpm = 1400; s.gearDown = false;
        auto a = evaluate(s, true);
        CHECK(a.verdict == Verdict::Unstable);
        CHECK(a.deviations.size() == 3);
        CHECK(a.goAroundRecommended());
    }

    // Secuencia: primera muestra inestable bajo la puerta.
    {
        std::vector<Sample> flight;
        Sample s = base(); s.altitudeFt = 2000; flight.push_back(s);
        s.altitudeFt = 1000; flight.push_back(s);            // estable
        s.altitudeFt = 700; s.sinkRateFpm = 1300; flight.push_back(s);  // inestable
        CHECK(firstUnstableIndex(flight, true) == 2);

        flight[2].sinkRateFpm = 800;
        CHECK(firstUnstableIndex(flight, true) == -1);
    }

    std::cout << "OK: " << passed << " comprobaciones superadas.\n";
    return 0;
}
