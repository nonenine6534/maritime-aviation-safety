#!/usr/bin/env python3
"""Pruebas del monitor de escora y balanceo (unittest, sin dependencias)."""

import math
import unittest

from monitor_escora import (
    Buque,
    escora_por_momento,
    evaluar,
    periodo_natural_balanceo,
    riesgo_resonancia,
)


class TestPeriodoNatural(unittest.TestCase):
    def test_valor_conocido(self):
        # manga 32 m, GM 1,6 m -> k=11,2; T=2*pi*11,2/sqrt(9,81*1,6) ≈ 17,8 s
        t = periodo_natural_balanceo(32.0, 1.6)
        self.assertAlmostEqual(t, 2 * math.pi * 11.2 / math.sqrt(9.81 * 1.6), places=6)
        self.assertTrue(16 < t < 20)

    def test_gm_menor_periodo_mayor(self):
        self.assertGreater(
            periodo_natural_balanceo(32.0, 0.4),
            periodo_natural_balanceo(32.0, 1.6),
        )

    def test_gm_no_positivo_devuelve_none(self):
        self.assertIsNone(periodo_natural_balanceo(32.0, 0.0))
        self.assertIsNone(periodo_natural_balanceo(32.0, -0.3))


class TestEscoraPorMomento(unittest.TestCase):
    def test_valor_conocido(self):
        # tan(theta) = 6000 / (30000*0,5) = 0,4 -> theta ≈ 21,8°
        self.assertAlmostEqual(
            escora_por_momento(6000, 30000, 0.5), math.degrees(math.atan(0.4)), places=6
        )

    def test_gm_negativo_es_vuelco(self):
        self.assertEqual(escora_por_momento(1000, 30000, -0.1), 90.0)

    def test_desplazamiento_invalido(self):
        with self.assertRaises(ValueError):
            escora_por_momento(1000, 0, 1.0)


class TestResonancia(unittest.TestCase):
    def test_periodos_iguales_riesgo_alto(self):
        self.assertEqual(riesgo_resonancia(15.0, 15.0), "ALTO")

    def test_periodos_lejanos_riesgo_bajo(self):
        self.assertEqual(riesgo_resonancia(15.0, 6.0), "BAJO")
        self.assertEqual(riesgo_resonancia(15.0, 30.0), "BAJO")


class TestEvaluar(unittest.TestCase):
    def test_buque_sano_ok(self):
        buque = Buque("Sano", manga_m=32.0, gm_m=1.6, angulo_inundacion_deg=40.0,
                      escora_permanente_deg=1.0, amplitud_balanceo_deg=6.0)
        inf = evaluar(buque, periodo_encuentro_olas_s=11.0)
        self.assertEqual(inf.nivel, "OK")
        self.assertAlmostEqual(inf.margen_inundacion_deg, 33.0)

    def test_gm_bajo_es_peligro(self):
        buque = Buque("Blando", manga_m=32.0, gm_m=0.12, angulo_inundacion_deg=35.0,
                      amplitud_balanceo_deg=14.0)
        inf = evaluar(buque)
        self.assertEqual(inf.nivel, "PELIGRO")
        self.assertTrue(any("GM" in a for a in inf.avisos))

    def test_inundacion_es_critico(self):
        buque = Buque("Inundando", manga_m=24.0, gm_m=1.1,
                      angulo_inundacion_deg=20.0, escora_permanente_deg=9.0,
                      amplitud_balanceo_deg=16.0)
        inf = evaluar(buque)
        self.assertLessEqual(inf.margen_inundacion_deg, 0)
        self.assertIn(inf.nivel, ("PELIGRO", "CRITICO"))

    def test_gm_negativo_critico(self):
        buque = Buque("Inestable", manga_m=20.0, gm_m=-0.2,
                      angulo_inundacion_deg=30.0)
        inf = evaluar(buque)
        self.assertEqual(inf.nivel, "CRITICO")
        self.assertIsNone(inf.periodo_natural_s)

    def test_resonancia_avisa(self):
        buque = Buque("Resonante", manga_m=32.0, gm_m=1.6,
                      angulo_inundacion_deg=40.0, amplitud_balanceo_deg=10.0)
        periodo = periodo_natural_balanceo(32.0, 1.6)
        inf = evaluar(buque, periodo_encuentro_olas_s=periodo)
        self.assertTrue(any("sincrónico" in a for a in inf.avisos))

    def test_datos_invalidos(self):
        with self.assertRaises(ValueError):
            Buque("Mal", manga_m=0, gm_m=1.0, angulo_inundacion_deg=30.0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
