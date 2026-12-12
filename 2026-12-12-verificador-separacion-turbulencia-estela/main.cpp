// Verificador de separacion por turbulencia de estela (wake turbulence)
//
// Proyecto educativo de seguridad aerea: comprueba si un avion que sigue a
// otro mantiene la distancia minima recomendada segun la categoria de
// estela de ambos (Super / Heavy / Medium / Light), y cuanto debe esperar
// o alejarse si no la cumple.
//
// La turbulencia de estela de un avion pesado puede volcar o hacer perder
// el control a un avion ligero que lo sigue demasiado cerca, sobre todo en
// despegue y aterrizaje. Este programa ayuda a visualizar ese riesgo.
//
// NOTA: valores de referencia tipo OACI con fines educativos. No usar para
// operaciones reales: siempre manda el AIP local y el control de transito.
//
// Uso:
//   ./estela                -> demo con datos de ejemplo
//   ./estela --test         -> pruebas automaticas
//   ./estela Heavy Light 4.5  -> comprueba un caso concreto (distancia en NM)

#include <algorithm>
#include <cctype>
#include <cmath>
#include <iostream>
#include <string>
#include <vector>

enum class Categoria { Light, Medium, Heavy, Super };

std::string nombre(Categoria c) {
    switch (c) {
        case Categoria::Light:  return "Light";
        case Categoria::Medium: return "Medium";
        case Categoria::Heavy:  return "Heavy";
        case Categoria::Super:  return "Super";
    }
    return "?";
}

// Acepta el nombre en ingles o espanol, sin importar mayusculas.
bool parseCategoria(const std::string& texto, Categoria& salida) {
    std::string t;
    for (char ch : texto) t += static_cast<char>(std::tolower(ch));
    if (t == "light"  || t == "ligero")  { salida = Categoria::Light;  return true; }
    if (t == "medium" || t == "medio")   { salida = Categoria::Medium; return true; }
    if (t == "heavy"  || t == "pesado")  { salida = Categoria::Heavy;  return true; }
    if (t == "super")                    { salida = Categoria::Super;  return true; }
    return false;
}

// Distancia minima recomendada en millas nauticas (NM) detras del lider.
// Tabla de referencia tipo OACI para aproximacion; si no hay requisito
// especial por estela se devuelve la separacion radar tipica de 3 NM.
double separacionMinimaNM(Categoria lider, Categoria seguidor) {
    if (lider == Categoria::Super) {
        if (seguidor == Categoria::Heavy)  return 6.0;
        if (seguidor == Categoria::Medium) return 7.0;
        if (seguidor == Categoria::Light)  return 8.0;
        return 6.0; // Super detras de Super
    }
    if (lider == Categoria::Heavy) {
        if (seguidor == Categoria::Heavy)  return 4.0;
        if (seguidor == Categoria::Medium) return 5.0;
        if (seguidor == Categoria::Light)  return 6.0;
    }
    if (lider == Categoria::Medium && seguidor == Categoria::Light) {
        return 5.0;
    }
    return 3.0; // sin requisito especial por estela
}

// Tiempo minimo de espera en despegue (segundos) tras un lider pesado,
// cuando el seguidor despega desde la misma pista o una interseccion.
int esperaDespegueSeg(Categoria lider, Categoria seguidor) {
    if (lider == Categoria::Super && seguidor != Categoria::Super) return 180;
    if (lider == Categoria::Heavy &&
        (seguidor == Categoria::Medium || seguidor == Categoria::Light)) return 120;
    if (lider == Categoria::Medium && seguidor == Categoria::Light) return 120;
    return 0; // sin espera especial por estela
}

struct Resultado {
    double minimaNM;
    double margenNM;   // distancia actual - minima (negativo = inseguro)
    bool seguro;
    int esperaSeg;
};

Resultado verificar(Categoria lider, Categoria seguidor, double distanciaNM) {
    Resultado r;
    r.minimaNM = separacionMinimaNM(lider, seguidor);
    r.margenNM = distanciaNM - r.minimaNM;
    r.seguro = distanciaNM >= r.minimaNM;
    r.esperaSeg = esperaDespegueSeg(lider, seguidor);
    return r;
}

void imprimirCaso(Categoria lider, Categoria seguidor, double distanciaNM) {
    Resultado r = verificar(lider, seguidor, distanciaNM);
    std::cout << nombre(seguidor) << " detras de " << nombre(lider)
              << " a " << distanciaNM << " NM -> minima " << r.minimaNM
              << " NM | " << (r.seguro ? "SEGURO" : "INSEGURO")
              << " (margen " << r.margenNM << " NM)";
    if (!r.seguro) {
        std::cout << " | alejarse " << -r.margenNM << " NM mas";
    }
    if (r.esperaSeg > 0) {
        std::cout << " | en despegue esperar " << r.esperaSeg << " s";
    }
    std::cout << "\n";
}

int ejecutarPruebas() {
    int fallos = 0;
    auto comprobar = [&](bool condicion, const std::string& descripcion) {
        std::cout << (condicion ? "[OK]   " : "[FALLO] ") << descripcion << "\n";
        if (!condicion) ++fallos;
    };

    comprobar(separacionMinimaNM(Categoria::Heavy, Categoria::Light) == 6.0,
              "Heavy -> Light exige 6 NM");
    comprobar(separacionMinimaNM(Categoria::Super, Categoria::Light) == 8.0,
              "Super -> Light exige 8 NM");
    comprobar(separacionMinimaNM(Categoria::Medium, Categoria::Light) == 5.0,
              "Medium -> Light exige 5 NM");
    comprobar(separacionMinimaNM(Categoria::Light, Categoria::Heavy) == 3.0,
              "Light -> Heavy sin requisito especial (3 NM)");
    comprobar(!verificar(Categoria::Heavy, Categoria::Light, 4.5).seguro,
              "Light a 4.5 NM tras Heavy es inseguro");
    comprobar(verificar(Categoria::Heavy, Categoria::Light, 6.0).seguro,
              "Light a 6 NM tras Heavy es seguro (justo en el minimo)");
    comprobar(verificar(Categoria::Heavy, Categoria::Medium, 7.0).seguro,
              "Medium a 7 NM tras Heavy es seguro");
    comprobar(esperaDespegueSeg(Categoria::Heavy, Categoria::Light) == 120,
              "Despegue Light tras Heavy: esperar 120 s");
    comprobar(esperaDespegueSeg(Categoria::Light, Categoria::Light) == 0,
              "Despegue Light tras Light: sin espera especial");

    Categoria c;
    comprobar(parseCategoria("pesado", c) && c == Categoria::Heavy,
              "parseCategoria acepta 'pesado'");
    comprobar(!parseCategoria("globo", c),
              "parseCategoria rechaza categorias desconocidas");

    std::cout << (fallos == 0 ? "\nTodas las pruebas pasaron.\n"
                              : "\nHubo pruebas fallidas.\n");
    return fallos == 0 ? 0 : 1;
}

int main(int argc, char* argv[]) {
    std::vector<std::string> args(argv + 1, argv + argc);

    if (!args.empty() && args[0] == "--test") {
        return ejecutarPruebas();
    }

    if (args.size() == 3) {
        Categoria lider, seguidor;
        if (!parseCategoria(args[0], lider) || !parseCategoria(args[1], seguidor)) {
            std::cerr << "Categorias validas: Super, Heavy, Medium, Light "
                         "(o super, pesado, medio, ligero)\n";
            return 1;
        }
        double distancia = std::stod(args[2]);
        if (distancia < 0) {
            std::cerr << "La distancia no puede ser negativa.\n";
            return 1;
        }
        imprimirCaso(lider, seguidor, distancia);
        return verificar(lider, seguidor, distancia).seguro ? 0 : 2;
    }

    // Demo con datos de ejemplo
    std::cout << "=== Verificador de turbulencia de estela (demo) ===\n\n";
    imprimirCaso(Categoria::Heavy,  Categoria::Light,  4.5); // inseguro
    imprimirCaso(Categoria::Heavy,  Categoria::Light,  6.5); // seguro
    imprimirCaso(Categoria::Super,  Categoria::Medium, 6.0); // inseguro
    imprimirCaso(Categoria::Medium, Categoria::Light,  5.0); // justo
    imprimirCaso(Categoria::Light,  Categoria::Heavy,  3.5); // seguro
    std::cout << "\nPrueba un caso: ./estela Heavy Light 4.5\n";
    std::cout << "Pruebas automaticas: ./estela --test\n";
    return 0;
}
