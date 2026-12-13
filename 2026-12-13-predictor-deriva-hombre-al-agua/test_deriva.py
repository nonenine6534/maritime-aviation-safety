#!/usr/bin/env python3
"""Pruebas automáticas del predictor de deriva de hombre al agua."""

import math
import unittest

from deriva_hombre_al_agua import patron_cuadrado_expansivo, predecir_deriva


class TestDeriva(unittest.TestCase):
    def test_sin_corriente_ni_viento_no_se_mueve(self):
        p = predecir_deriva(23.15, -82.35, horas=3.0, corriente_kt=0.0,
                            corriente_hacia_deg=90.0, viento_kt=0.0,
                            viento_desde_deg=0.0)
        self.assertAlmostEqual(p.lat, 23.15)
        self.assertAlmostEqual(p.lon, -82.35)
        self.assertAlmostEqual(p.distancia_deriva_nm, 0.0)

    def test_corriente_hacia_el_norte_sube_la_latitud(self):
        # 2 kt hacia el norte durante 1 h = 2 nm = 2 minutos de latitud.
        p = predecir_deriva(23.0, -82.0, horas=1.0, corriente_kt=2.0,
                            corriente_hacia_deg=0.0, viento_kt=0.0,
                            viento_desde_deg=0.0)
        self.assertAlmostEqual(p.lat, 23.0 + 2.0 / 60.0, places=6)
        self.assertAlmostEqual(p.lon, -82.0, places=6)
        self.assertAlmostEqual(p.rumbo_deriva_deg, 0.0, places=6)

    def test_viento_del_oeste_empuja_hacia_el_este(self):
        # Viento DESDE el oeste (270°) empuja HACIA el este.
        p = predecir_deriva(23.0, -82.0, horas=1.0, corriente_kt=0.0,
                            corriente_hacia_deg=0.0, viento_kt=20.0,
                            viento_desde_deg=270.0)
        self.assertGreater(p.lon, -82.0)
        self.assertAlmostEqual(p.lat, 23.0, places=6)
        # Abatimiento del 2 % de 20 kt = 0.4 kt.
        self.assertAlmostEqual(p.velocidad_deriva_kt, 0.4, places=6)

    def test_corriente_y_viento_se_suman_como_vectores(self):
        # Corriente 1.5 kt al este + viento del norte 15 kt (0.3 kt al sur).
        p = predecir_deriva(23.15, -82.35, horas=2.0, corriente_kt=1.5,
                            corriente_hacia_deg=90.0, viento_kt=15.0,
                            viento_desde_deg=0.0)
        self.assertAlmostEqual(p.velocidad_deriva_kt, math.hypot(1.5, 0.3), places=6)
        self.assertGreater(p.lon, -82.35)   # deriva hacia el este
        self.assertLess(p.lat, 23.15)       # y ligeramente hacia el sur

    def test_radio_de_busqueda_crece_con_el_tiempo(self):
        base = dict(corriente_kt=1.0, corriente_hacia_deg=90.0,
                    viento_kt=10.0, viento_desde_deg=0.0)
        p1 = predecir_deriva(23.0, -82.0, horas=1.0, **base)
        p4 = predecir_deriva(23.0, -82.0, horas=4.0, **base)
        self.assertGreater(p4.radio_busqueda_nm, p1.radio_busqueda_nm)
        self.assertGreater(p4.area_busqueda_km2, p1.area_busqueda_km2)

    def test_horas_negativas_dan_error(self):
        with self.assertRaises(ValueError):
            predecir_deriva(23.0, -82.0, horas=-1.0, corriente_kt=0.0,
                            corriente_hacia_deg=0.0, viento_kt=0.0,
                            viento_desde_deg=0.0)

    def test_patron_expansivo_empieza_en_el_datum(self):
        puntos = patron_cuadrado_expansivo(23.0, -82.0, separacion_nm=0.5, piernas=6)
        self.assertEqual(len(puntos), 7)          # datum + 6 puntos de giro
        self.assertEqual(puntos[0], (23.0, -82.0))
        # La primera pierna va hacia el norte: sube la latitud.
        self.assertGreater(puntos[1][0], 23.0)


if __name__ == "__main__":
    unittest.main()
