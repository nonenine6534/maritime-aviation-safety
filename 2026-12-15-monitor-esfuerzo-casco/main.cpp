// Monitor de esfuerzo del casco (hull stress monitoring)
//
// Convierte las lecturas de dos galgas extensometricas (cubierta y quilla,
// en microdeformaciones) en esfuerzos longitudinales del casco, detecta si
// el buque esta en quebranto (hogging) o arrufo (sagging) y avisa cuando el
// esfuerzo se acerca al limite elastico del acero.
//
// Idea fisica:
//   esfuerzo = E * deformacion        (ley de Hooke, E del acero ~200 GPa)
//   1000 microdeformaciones = 200 MPa en acero.
//   Cubierta en traccion + quilla en compresion  -> quebranto (hogging):
//     la ola levanta el centro del buque y los extremos caen.
//   Cubierta en compresion + quilla en traccion  -> arrufo (sagging):
//     el centro queda en el seno de la ola y los extremos apoyados en crestas.
//
// Uso:
//   ./casco                              demo con datos de ejemplo
//   ./casco --test                       pruebas automaticas
//   ./casco <cubierta> <quilla> [fluencia]
//       lecturas en microdeformaciones (con signo: + traccion, - compresion)
//       y limite elastico opcional en MPa (por defecto 355, acero AH36)
//
// Codigo de salida: 0 normal/vigilancia, 2 alerta, 3 peligro.

#include <cmath>
#include <cstdlib>
#include <iostream>
#include <string>
#include <vector>

namespace {

// Modulo de Young del acero naval, en MPa (200 GPa).
constexpr double kModuloAceroMPa = 200000.0;
// Limite elastico tipico del acero AH36, en MPa.
constexpr double kFluenciaDefectoMPa = 355.0;

// Umbrales como fraccion del limite elastico.
constexpr double kUmbralVigilancia = 0.50;
constexpr double kUmbralAlerta = 0.70;
constexpr double kUmbralPeligro = 0.85;

enum class Nivel { Normal, Vigilancia, Alerta, Peligro };
enum class Flexion { Quebranto, Arrufo, Neutra };

struct Lectura {
    double microCubierta;  // microdeformaciones en cubierta (+ traccion)
    double microQuilla;    // microdeformaciones en quilla   (+ traccion)
};

struct Analisis {
    double esfuerzoCubiertaMPa;
    double esfuerzoQuillaMPa;
    double esfuerzoMaximoMPa;   // mayor valor absoluto de los dos
    double fraccionFluencia;    // esfuerzo maximo / limite elastico
    double flexionMPa;          // (cubierta - quilla) / 2: signo = tipo
    Flexion flexion;
    Nivel nivel;
    std::string recomendacion;
};

// Ley de Hooke: microdeformaciones -> MPa.
double esfuerzoDesdeMicro(double micro) {
    return kModuloAceroMPa * micro / 1.0e6;
}

Nivel clasificar(double fraccion) {
    if (fraccion >= kUmbralPeligro) return Nivel::Peligro;
    if (fraccion >= kUmbralAlerta) return Nivel::Alerta;
    if (fraccion >= kUmbralVigilancia) return Nivel::Vigilancia;
    return Nivel::Normal;
}

std::string nombreNivel(Nivel n) {
    switch (n) {
        case Nivel::Normal: return "NORMAL";
        case Nivel::Vigilancia: return "VIGILANCIA";
        case Nivel::Alerta: return "ALERTA";
        case Nivel::Peligro: return "PELIGRO";
    }
    return "?";
}

std::string nombreFlexion(Flexion f) {
    switch (f) {
        case Flexion::Quebranto: return "quebranto (hogging)";
        case Flexion::Arrufo: return "arrufo (sagging)";
        case Flexion::Neutra: return "sin flexion clara";
    }
    return "?";
}

Analisis analizar(const Lectura& lectura, double fluenciaMPa) {
    Analisis a;
    a.esfuerzoCubiertaMPa = esfuerzoDesdeMicro(lectura.microCubierta);
    a.esfuerzoQuillaMPa = esfuerzoDesdeMicro(lectura.microQuilla);
    a.esfuerzoMaximoMPa = std::max(std::fabs(a.esfuerzoCubiertaMPa),
                                   std::fabs(a.esfuerzoQuillaMPa));
    a.fraccionFluencia = (fluenciaMPa > 0) ? a.esfuerzoMaximoMPa / fluenciaMPa : 0.0;
    a.flexionMPa = (a.esfuerzoCubiertaMPa - a.esfuerzoQuillaMPa) / 2.0;
    // Flexion positiva: cubierta en traccion -> quebranto.
    // Flexion negativa: cubierta en compresion -> arrufo.
    // Por debajo de 5 MPa se considera ruido / sin flexion clara.
    if (a.flexionMPa > 5.0) a.flexion = Flexion::Quebranto;
    else if (a.flexionMPa < -5.0) a.flexion = Flexion::Arrufo;
    else a.flexion = Flexion::Neutra;
    a.nivel = clasificar(a.fraccionFluencia);
    switch (a.nivel) {
        case Nivel::Normal:
            a.recomendacion = "sin accion; seguir registrando";
            break;
        case Nivel::Vigilancia:
            a.recomendacion = "vigilar la tendencia y revisar la estiba";
            break;
        case Nivel::Alerta:
            a.recomendacion = "reducir velocidad y/o cambiar rumbo respecto a la ola";
            break;
        case Nivel::Peligro:
            a.recomendacion = "reducir velocidad ya, cambiar rumbo y avisar a la compania";
            break;
    }
    return a;
}

// Tendencia de una serie de lecturas (una por minuto): pendiente del
// esfuerzo maximo en MPa/min por minimos cuadrados, y minutos estimados
// hasta alcanzar el umbral de alerta si sigue subiendo (-1 si no sube
// o si ya esta por encima).
struct Tendencia {
    double pendienteMPaPorMin;
    double minutosHastaAlerta;
};

Tendencia tendencia(const std::vector<Lectura>& serie, double fluenciaMPa) {
    Tendencia t{0.0, -1.0};
    const std::size_t n = serie.size();
    if (n < 2) return t;
    double sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (std::size_t i = 0; i < n; ++i) {
        const double x = static_cast<double>(i);  // minutos
        const double y = analizar(serie[i], fluenciaMPa).esfuerzoMaximoMPa;
        sx += x; sy += y; sxx += x * x; sxy += x * y;
    }
    const double denominador = n * sxx - sx * sx;
    if (denominador == 0) return t;
    t.pendienteMPaPorMin = (n * sxy - sx * sy) / denominador;
    const double actual = analizar(serie.back(), fluenciaMPa).esfuerzoMaximoMPa;
    const double umbral = kUmbralAlerta * fluenciaMPa;
    if (t.pendienteMPaPorMin > 0 && actual < umbral) {
        t.minutosHastaAlerta = (umbral - actual) / t.pendienteMPaPorMin;
    }
    return t;
}

int codigoSalida(Nivel n) {
    if (n == Nivel::Peligro) return 3;
    if (n == Nivel::Alerta) return 2;
    return 0;
}

void imprimir(const std::string& etiqueta, const Lectura& lectura,
              double fluenciaMPa) {
    const Analisis a = analizar(lectura, fluenciaMPa);
    std::cout << etiqueta << ": cubierta " << a.esfuerzoCubiertaMPa
              << " MPa, quilla " << a.esfuerzoQuillaMPa << " MPa | "
              << nombreFlexion(a.flexion) << " | maximo "
              << a.esfuerzoMaximoMPa << " MPa ("
              << static_cast<int>(std::round(a.fraccionFluencia * 100))
              << "% del limite elastico) | " << nombreNivel(a.nivel)
              << " -> " << a.recomendacion << "\n";
}

int demo() {
    std::cout << "=== Monitor de esfuerzo del casco (demo) ===\n"
              << "Acero AH36, limite elastico " << kFluenciaDefectoMPa
              << " MPa. Lecturas en microdeformaciones.\n\n";
    imprimir("Puerto, cargado    ", {250, -180}, kFluenciaDefectoMPa);
    imprimir("Mar moderada       ", {620, -540}, kFluenciaDefectoMPa);
    imprimir("Temporal, arrufo   ", {-1050, 980}, kFluenciaDefectoMPa);
    imprimir("Temporal, quebranto", {1450, -1320}, kFluenciaDefectoMPa);
    imprimir("Golpe de mar       ", {1620, -1500}, kFluenciaDefectoMPa);

    // Serie de 6 minutos con el esfuerzo subiendo al entrar en mal tiempo.
    const std::vector<Lectura> serie = {
        {500, -430}, {580, -500}, {660, -570},
        {740, -640}, {820, -710}, {900, -780},
    };
    const Tendencia t = tendencia(serie, kFluenciaDefectoMPa);
    std::cout << "\nTendencia (6 min): +" << t.pendienteMPaPorMin
              << " MPa/min; al ritmo actual se alcanza el umbral de alerta en ~"
              << static_cast<int>(std::round(t.minutosHastaAlerta))
              << " min si no se reduce velocidad.\n";
    return 0;
}

bool cerca(double a, double b, double tol = 1e-6) {
    return std::fabs(a - b) <= tol;
}

int pruebas() {
    int fallos = 0;
    auto comprobar = [&](const std::string& nombre, bool ok) {
        std::cout << (ok ? "OK   " : "FALLO") << " " << nombre << "\n";
        if (!ok) ++fallos;
    };

    // 1000 microdeformaciones en acero = 200 MPa.
    comprobar("Hooke: 1000 micro = 200 MPa",
              cerca(esfuerzoDesdeMicro(1000), 200.0));
    comprobar("Hooke: -500 micro = -100 MPa",
              cerca(esfuerzoDesdeMicro(-500), -100.0));

    // Puerto: esfuerzo bajo -> NORMAL, quebranto leve.
    const Analisis puerto = analizar({250, -180}, 355);
    comprobar("puerto es NORMAL", puerto.nivel == Nivel::Normal);
    comprobar("cubierta en traccion = quebranto",
              puerto.flexion == Flexion::Quebranto);

    // Arrufo: cubierta en compresion, quilla en traccion.
    const Analisis arrufo = analizar({-1050, 980}, 355);
    comprobar("cubierta en compresion = arrufo",
              arrufo.flexion == Flexion::Arrufo);
    comprobar("210 MPa de 355 = VIGILANCIA",
              arrufo.nivel == Nivel::Vigilancia);

    // Quebranto fuerte: 290 MPa = 82% -> ALERTA.
    const Analisis fuerte = analizar({1450, -1320}, 355);
    comprobar("290 MPa de 355 = ALERTA", fuerte.nivel == Nivel::Alerta);
    comprobar("fraccion de fluencia ~0.82",
              cerca(fuerte.fraccionFluencia, 290.0 / 355.0, 1e-9));

    // Golpe de mar: 324 MPa = 91% -> PELIGRO, salida 3.
    const Analisis peligro = analizar({1620, -1500}, 355);
    comprobar("324 MPa de 355 = PELIGRO", peligro.nivel == Nivel::Peligro);
    comprobar("codigo de salida de PELIGRO es 3",
              codigoSalida(peligro.nivel) == 3);

    // Sin flexion: ambas galgas casi iguales.
    comprobar("lecturas iguales = sin flexion clara",
              analizar({100, 110}, 355).flexion == Flexion::Neutra);

    // Otro acero (mild steel, 235 MPa): el mismo esfuerzo es mas grave.
    comprobar("con fluencia 235, 210 MPa = PELIGRO",
              analizar({-1050, 980}, 235).nivel == Nivel::Peligro);

    // Tendencia creciente: pendiente positiva y aviso con minutos > 0.
    const std::vector<Lectura> serie = {
        {500, -430}, {580, -500}, {660, -570},
        {740, -640}, {820, -710}, {900, -780},
    };
    const Tendencia t = tendencia(serie, 355);
    comprobar("tendencia creciente detectada", t.pendienteMPaPorMin > 0);
    comprobar("minutos hasta alerta estimados",
              t.minutosHastaAlerta > 3 && t.minutosHastaAlerta < 6);

    // Tendencia plana: sin aviso.
    const std::vector<Lectura> plana = {{500, -430}, {500, -430}, {500, -430}};
    comprobar("tendencia plana no avisa",
              tendencia(plana, 355).minutosHastaAlerta == -1);

    std::cout << (fallos == 0 ? "\nTodas las pruebas pasan.\n"
                               : "\nHay pruebas fallando.\n");
    return fallos == 0 ? 0 : 1;
}

}  // namespace

int main(int argc, char* argv[]) {
    std::cout.setf(std::ios::fixed);
    std::cout.precision(0);
    if (argc >= 2 && std::string(argv[1]) == "--test") return pruebas();
    if (argc >= 3) {
        const double cubierta = std::atof(argv[1]);
        const double quilla = std::atof(argv[2]);
        const double fluencia =
            (argc >= 4) ? std::atof(argv[3]) : kFluenciaDefectoMPa;
        imprimir("Lectura", {cubierta, quilla}, fluencia);
        return codigoSalida(analizar({cubierta, quilla}, fluencia).nivel);
    }
    return demo();
}
