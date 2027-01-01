"""Pruebas de la calculadora de ventana de marea y UKC."""

import unittest

from ventana_marea_ukc import (
    Buque, ExtremoMarea, altura_marea, squat_m, ukc_m, ventanas_seguras,
)

EXTREMOS = [
    ExtremoMarea(0.0, 0.4),
    ExtremoMarea(6.2, 2.1),
    ExtremoMarea(12.4, 0.3),
    ExtremoMarea(18.6, 2.3),
    ExtremoMarea(24.0, 0.5),
]


class TestMarea(unittest.TestCase):
    def test_en_los_extremos_da_la_altura_exacta(self):
        self.assertAlmostEqual(altura_marea(EXTREMOS, 6.2), 2.1)
        self.assertAlmostEqual(altura_marea(EXTREMOS, 12.4), 0.3)

    def test_punto_medio_es_la_media(self):
        # A mitad del semiciclo el coseno da justo la media de alturas.
        self.assertAlmostEqual(altura_marea(EXTREMOS, 3.1), (0.4 + 2.1) / 2)

    def test_fuera_de_rango_usa_extremo_cercano(self):
        self.assertEqual(altura_marea(EXTREMOS, -1), 0.4)
        self.assertEqual(altura_marea(EXTREMOS, 25), 0.5)


class TestSquatYUkc(unittest.TestCase):
    def test_squat_crece_con_el_cuadrado_de_la_velocidad(self):
        lento = Buque("A", 10, 4)
        rapido = Buque("A", 10, 8)
        self.assertAlmostEqual(squat_m(rapido, 30), 4 * squat_m(lento, 30))

    def test_canal_confinado_duplica_el_squat(self):
        buque = Buque("A", 10, 6)
        self.assertAlmostEqual(squat_m(buque, 15), 2 * squat_m(buque, 25))

    def test_ukc_negativo_si_el_calado_supera_la_sonda(self):
        buque = Buque("A", calado_m=12, velocidad_nudos=0)
        self.assertLess(ukc_m(buque, 11.0, 0.3), 0)

    def test_mas_marea_mas_ukc(self):
        buque = Buque("A", calado_m=11.8, velocidad_nudos=6)
        self.assertGreater(ukc_m(buque, 11.0, 2.3), ukc_m(buque, 11.0, 0.3))


class TestVentanas(unittest.TestCase):
    def test_hay_dos_ventanas_alrededor_de_las_pleamares(self):
        buque = Buque("Granelero", 11.8, 6, 0.82)
        ventanas = ventanas_seguras(buque, 11.0, EXTREMOS)
        self.assertEqual(len(ventanas), 2)
        # Cada ventana contiene su pleamar.
        self.assertLessEqual(ventanas[0][0], 6.2)
        self.assertGreaterEqual(ventanas[0][1], 6.2)
        self.assertLessEqual(ventanas[1][0], 18.6)
        self.assertGreaterEqual(ventanas[1][1], 18.6)

    def test_ir_mas_lento_ensancha_la_ventana(self):
        rapido = Buque("G", 11.8, 8, 0.82)
        lento = Buque("G", 11.8, 4, 0.82)
        total = lambda vs: sum(fin - ini for ini, fin in vs)
        self.assertGreater(total(ventanas_seguras(lento, 11.0, EXTREMOS)),
                           total(ventanas_seguras(rapido, 11.0, EXTREMOS)))

    def test_sin_sonda_suficiente_no_hay_ventana(self):
        buque = Buque("G", 14.0, 6, 0.82)
        self.assertEqual(ventanas_seguras(buque, 11.0, EXTREMOS), [])


if __name__ == "__main__":
    unittest.main()
