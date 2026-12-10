"""Pruebas automáticas del monitor de envolvente de vuelo (unittest)."""

import unittest

from envolvente_vuelo import (
    Envolvente,
    EstadoVuelo,
    Nivel,
    evaluar,
    velocidad_perdida_ajustada,
)


class TestEnvolventeVuelo(unittest.TestCase):
    def setUp(self):
        self.avion = Envolvente()

    def test_crucero_seguro(self):
        informe = evaluar(self.avion, EstadoVuelo(110, 6500, 3.0))
        self.assertEqual(informe.nivel, Nivel.SEGURO)
        self.assertEqual(informe.alertas, [])

    def test_perdida_por_baja_velocidad(self):
        informe = evaluar(self.avion, EstadoVuelo(50, 3000, 15.0))
        self.assertEqual(informe.nivel, Nivel.PELIGRO)
        self.assertIn("PERDIDA", [a.codigo for a in informe.alertas])

    def test_flaps_reducen_vs(self):
        limpia = velocidad_perdida_ajustada(self.avion, EstadoVuelo(60, 1000, 5.0))
        aterrizaje = velocidad_perdida_ajustada(
            self.avion, EstadoVuelo(60, 1000, 5.0, configuracion="aterrizaje"))
        self.assertLess(aterrizaje, limpia)

    def test_perdida_acelerada_en_viraje(self):
        # A 2 g la Vs sube ~41 %: 70 kt ya no basta aunque en recto sí.
        informe = evaluar(self.avion, EstadoVuelo(70, 3000, 10.0, factor_carga_g=2.0))
        self.assertEqual(informe.nivel, Nivel.PELIGRO)
        self.assertGreater(informe.velocidad_perdida_ajustada_kt, 70)

    def test_exceso_de_velocidad(self):
        informe = evaluar(self.avion, EstadoVuelo(175, 4000, 1.0))
        self.assertEqual(informe.nivel, Nivel.PELIGRO)
        self.assertIn("EXCESO_VELOCIDAD", [a.codigo for a in informe.alertas])

    def test_sobre_vno_es_precaucion(self):
        informe = evaluar(self.avion, EstadoVuelo(140, 4000, 2.0))
        self.assertEqual(informe.nivel, Nivel.PRECAUCION)

    def test_sobrecarga_g_y_techo(self):
        informe = evaluar(self.avion, EstadoVuelo(100, 15000, 4.0, factor_carga_g=4.5))
        codigos = [a.codigo for a in informe.alertas]
        self.assertIn("SOBRECARGA_G", codigos)
        self.assertIn("SOBRE_TECHO", codigos)
        self.assertEqual(informe.nivel, Nivel.PELIGRO)

    def test_mach_maximo(self):
        jet = Envolvente(mach_max=0.82)
        informe = evaluar(jet, EstadoVuelo(300, 35000, 2.0, mach=0.85))
        # El techo por defecto (14000 ft) también salta; basta el Mach.
        self.assertIn("EXCESO_MACH", [a.codigo for a in informe.alertas])


if __name__ == "__main__":
    unittest.main(verbosity=2)
