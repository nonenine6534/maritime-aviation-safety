// Detector de anomalías en datos AIS
//
// Lee informes AIS simplificados en CSV (mmsi,fecha_hora,lat,lon,sog,cog)
// y señala los que no cuadran con la física ni con el comportamiento
// normal de un buque. Cada anomalía puede indicar un fallo del equipo,
// un error de transmisión, una suplantación de identidad (spoofing) o
// un buque que apaga su AIS para navegar "a oscuras".
//
// Anomalías detectadas:
//   POSICION_INVALIDA   latitud/longitud fuera de rango, o (0, 0)
//   VELOCIDAD_IMPOSIBLE velocidad informada mayor de 50 nudos (o negativa)
//   SALTO_POSICION      velocidad implícita entre dos informes > 60 nudos
//   RUMBO_BRUSCO        giro de más de 90 grados en menos de 5 minutos
//   SILENCIO_AIS        más de 30 minutos sin informes del mismo buque
//   MMSI_DUPLICADO      mismo MMSI en dos sitios lejanos casi a la vez
//
// Uso:
//   ./ais_anomaly [archivo.csv]     (por defecto: sample_ais.csv)
//
// Compilación:
//   g++ -std=c++17 -Wall -Wextra -O2 -o ais_anomaly ais_anomaly.cpp

#include <algorithm>
#include <cmath>
#include <fstream>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <vector>

namespace {

// Radio de la Tierra en millas náuticas.
constexpr double RADIO_TIERRA_MN = 3440.065;
// Un buque mercante no supera los 50 nudos; por encima es imposible.
constexpr double SOG_MAXIMA_KN = 50.0;
// Velocidad implícita máxima creíble entre dos informes consecutivos.
constexpr double VELOCIDAD_IMPL_MAX_KN = 60.0;
// Giro brusco: más de 90 grados en menos de 5 minutos a 5 nudos o más.
constexpr double GIRO_MAX_GRADOS = 90.0;
constexpr long long GIRO_MAX_SEGUNDOS = 300;
constexpr double GIRO_MIN_SOG_KN = 5.0;
// Silencio AIS: más de 30 minutos sin informes.
constexpr long long SILENCIO_MAX_SEGUNDOS = 1800;
// Mismo MMSI, dos posiciones a más de 1 mn en menos de 60 segundos.
constexpr long long DUPLICADO_MAX_SEGUNDOS = 60;
constexpr double DUPLICADO_MIN_DISTANCIA_MN = 1.0;

struct Informe {
    std::string mmsi;
    long long t;  // segundos desde 1970-01-01T00:00:00Z
    double lat, lon;  // grados decimales
    double sog;       // nudos
    double cog;       // grados (0-360)
};

struct Anomalia {
    std::string tipo;
    std::string mmsi;
    long long t;
    std::string detalle;
};

double a_radianes(double grados) { return grados * M_PI / 180.0; }

// Días desde 1970-01-01 para una fecha civil (algoritmo de Hinnant).
long long dias_desde_epoca(int y, unsigned m, unsigned d) {
    y -= m <= 2;
    const long long era = (y >= 0 ? y : y - 399) / 400;
    const unsigned yoe = static_cast<unsigned>(y - era * 400);
    const unsigned doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
    const unsigned doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    return era * 146097 + static_cast<long long>(doe) - 719468;
}

// "2026-12-09T08:00:00Z" -> segundos desde la época. -1 si no se entiende.
long long parse_fecha(const std::string& s) {
    int y, mo, d, h, mi, se;
    if (std::sscanf(s.c_str(), "%d-%d-%dT%d:%d:%dZ", &y, &mo, &d, &h, &mi,
                    &se) != 6)
        return -1;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || h < 0 || h > 23 || mi < 0 ||
        mi > 59 || se < 0 || se > 60)
        return -1;
    return dias_desde_epoca(y, mo, d) * 86400 + h * 3600 + mi * 60 + se;
}

std::string formato_fecha(long long t) {
    long long dias = t / 86400;
    long long resto = t % 86400;
    long long z = dias + 719468;
    const long long era = (z >= 0 ? z : z - 146096) / 146097;
    const unsigned doe = static_cast<unsigned>(z - era * 146097);
    const unsigned yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    long long y = static_cast<long long>(yoe) + era * 400;
    const unsigned doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    const unsigned mp = (5 * doy + 2) / 153;
    const unsigned d = doy - (153 * mp + 2) / 5 + 1;
    const unsigned m = mp + (mp < 10 ? 3 : -9);
    y += m <= 2;
    std::ostringstream out;
    out << y << '-';
    if (m < 10) out << '0';
    out << m << '-';
    if (d < 10) out << '0';
    out << d << 'T';
    long long hh = resto / 3600, mm = (resto % 3600) / 60, ss = resto % 60;
    if (hh < 10) out << '0';
    out << hh << ':';
    if (mm < 10) out << '0';
    out << mm << ':';
    if (ss < 10) out << '0';
    out << ss << 'Z';
    return out.str();
}

// Distancia en millas náuticas (fórmula del haversine).
double distancia_mn(double lat1, double lon1, double lat2, double lon2) {
    double dlat = a_radianes(lat2 - lat1);
    double dlon = a_radianes(lon2 - lon1);
    double a = std::sin(dlat / 2) * std::sin(dlat / 2) +
               std::cos(a_radianes(lat1)) * std::cos(a_radianes(lat2)) *
                   std::sin(dlon / 2) * std::sin(dlon / 2);
    return 2 * RADIO_TIERRA_MN * std::asin(std::sqrt(a));
}

// Menor diferencia angular entre dos rumbos, en grados (0-180).
double diferencia_rumbo(double c1, double c2) {
    double d = std::fabs(c1 - c2);
    while (d >= 360.0) d -= 360.0;
    if (d > 180.0) d = 360.0 - d;
    return d;
}

bool posicion_valida(double lat, double lon) {
    if (lat < -90.0 || lat > 90.0 || lon < -180.0 || lon > 180.0) return false;
    if (lat == 0.0 && lon == 0.0) return false;  // (0,0) es "sin posición"
    return true;
}

std::string numero(double v, int decimales) {
    std::ostringstream out;
    out.setf(std::ios::fixed);
    out.precision(decimales);
    out << v;
    return out.str();
}

}  // namespace

int main(int argc, char** argv) {
    std::string ruta = argc > 1 ? argv[1] : "sample_ais.csv";
    std::ifstream in(ruta);
    if (!in) {
        std::cerr << "No puedo abrir " << ruta << "\n";
        return 1;
    }

    std::map<std::string, std::vector<Informe>> pistas;
    std::string linea;
    int leidos = 0, descartados = 0;
    while (std::getline(in, linea)) {
        if (linea.empty() || linea[0] == '#') continue;
        std::stringstream ss(linea);
        std::string mmsi, fecha, s_lat, s_lon, s_sog, s_cog;
        if (!std::getline(ss, mmsi, ',') || !std::getline(ss, fecha, ',') ||
            !std::getline(ss, s_lat, ',') || !std::getline(ss, s_lon, ',') ||
            !std::getline(ss, s_sog, ',') || !std::getline(ss, s_cog, ',')) {
            ++descartados;
            continue;
        }
        Informe inf;
        inf.mmsi = mmsi;
        inf.t = parse_fecha(fecha);
        try {
            inf.lat = std::stod(s_lat);
            inf.lon = std::stod(s_lon);
            inf.sog = std::stod(s_sog);
            inf.cog = std::stod(s_cog);
        } catch (...) {
            ++descartados;
            continue;
        }
        if (inf.t < 0) {
            ++descartados;
            continue;
        }
        pistas[mmsi].push_back(inf);
        ++leidos;
    }

    std::vector<Anomalia> anomalias;
    auto avisar = [&](const std::string& tipo, const Informe& inf,
                      const std::string& detalle) {
        anomalias.push_back({tipo, inf.mmsi, inf.t, detalle});
    };

    for (auto& [mmsi, pista] : pistas) {
        std::sort(pista.begin(), pista.end(),
                  [](const Informe& a, const Informe& b) { return a.t < b.t; });
        const Informe* previo = nullptr;
        for (const Informe& inf : pista) {
            if (!posicion_valida(inf.lat, inf.lon)) {
                avisar("POSICION_INVALIDA", inf,
                       "lat " + numero(inf.lat, 4) + ", lon " +
                           numero(inf.lon, 4) + " fuera de rango o (0, 0)");
                continue;  // no se usa como referencia de movimiento
            }
            if (inf.sog > SOG_MAXIMA_KN || inf.sog < 0) {
                avisar("VELOCIDAD_IMPOSIBLE", inf,
                       "SOG informada de " + numero(inf.sog, 1) +
                           " nudos (máximo creíble: " +
                           numero(SOG_MAXIMA_KN, 0) + ")");
            }
            if (previo != nullptr) {
                long long dt = inf.t - previo->t;
                double dist = distancia_mn(previo->lat, previo->lon, inf.lat,
                                           inf.lon);
                if (dt < DUPLICADO_MAX_SEGUNDOS &&
                    dist > DUPLICADO_MIN_DISTANCIA_MN) {
                    avisar("MMSI_DUPLICADO", inf,
                           "mismo MMSI a " + numero(dist, 1) +
                               " mn de distancia con solo " +
                               std::to_string(dt) +
                               " s de diferencia: dos buques o suplantación");
                } else if (dt > 0) {
                    double v_impl = dist / (dt / 3600.0);  // nudos
                    if (v_impl > VELOCIDAD_IMPL_MAX_KN) {
                        avisar("SALTO_POSICION", inf,
                               "recorrió " + numero(dist, 1) + " mn en " +
                                   std::to_string(dt / 60) +
                                   " min (velocidad implícita " +
                                   numero(v_impl, 0) + " nudos)");
                    }
                    double giro = diferencia_rumbo(previo->cog, inf.cog);
                    if (giro > GIRO_MAX_GRADOS && dt <= GIRO_MAX_SEGUNDOS &&
                        previo->sog >= GIRO_MIN_SOG_KN &&
                        inf.sog >= GIRO_MIN_SOG_KN) {
                        avisar("RUMBO_BRUSCO", inf,
                               "giro de " + numero(giro, 0) + " grados en " +
                                   std::to_string(dt / 60) +
                                   " min a " + numero(inf.sog, 1) +
                                   " nudos");
                    }
                    if (dt > SILENCIO_MAX_SEGUNDOS) {
                        avisar("SILENCIO_AIS", inf,
                               "sin informes durante " +
                                   std::to_string(dt / 60) +
                                   " minutos (posible AIS apagado)");
                    }
                }
            }
            previo = &inf;
        }
    }

    std::sort(anomalias.begin(), anomalias.end(),
              [](const Anomalia& a, const Anomalia& b) { return a.t < b.t; });

    std::map<std::string, int> conteo;
    for (const Anomalia& a : anomalias) {
        std::cout << "[" << a.tipo << "] MMSI " << a.mmsi << " "
                  << formato_fecha(a.t) << " — " << a.detalle << "\n";
        ++conteo[a.tipo];
    }

    std::cout << "\nResumen: " << leidos << " informes de " << pistas.size()
              << " buques, " << anomalias.size() << " anomalías";
    if (descartados > 0)
        std::cout << " (" << descartados << " líneas descartadas)";
    std::cout << ".\n";
    for (const auto& [tipo, n] : conteo)
        std::cout << "  " << tipo << ": " << n << "\n";
    return 0;
}
