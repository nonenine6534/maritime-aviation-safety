"""Pruebas del índice de riesgo de impacto de aves (unittest)."""

import unittest

from riesgo_aves import PESOS, ObservacionAves, categoria, evaluar


def escenario_base(**cambios):
    datos = dict(masa_ave_kg=0.35, cantidad=6, altura_m=400,
                  fase="aproximacion", velocidad_kmh=220,
                  hora="dia", habitat="urbano")
    datos.update(cambios)
    return ObservacionAves(**datos)


class TestIndiceRiesgoAves(unittest.TestCase):
    def test_pesos_suman_100(self):
        self.assertEqual(sum(PESOS.values()), 100)

    def test_peor_caso_es_critico(self):
        r = evaluar(ObservacionAves(
            masa_ave_kg=4.0, cantidad=30, altura_m=60, fase="despegue",
            velocidad_kmh=280, migracion=True, hora="amanecer",
            habitat="humedal"))
        self.assertEqual(r.categoria, "critico")
        self.assertGreaterEqual(r.indice, 75)

    def test_crucero_alto_es_bajo(self):
        r = evaluar(ObservacionAves(
            masa_ave_kg=0.1, cantidad=1, altura_m=8000, fase="crucero",
            velocidad_kmh=800, hora="dia", habitat="sin_agua"))
        self.assertEqual(r.categoria, "bajo")

    def test_mas_masa_mas_riesgo(self):
        ligero = evaluar(escenario_base(masa_ave_kg=0.2)).indice
        pesado = evaluar(escenario_base(masa_ave_kg=3.5)).indice
        self.assertGreater(pesado, ligero)

    def test_mas_altura_menos_riesgo(self):
        bajo = evaluar(escenario_base(altura_m=50)).indice
        alto = evaluar(escenario_base(altura_m=2500)).indice
        self.assertGreater(bajo, alto)

    def test_bandada_mayor_mas_riesgo(self):
        pocas = evaluar(escenario_base(cantidad=2)).indice
        muchas = evaluar(escenario_base(cantidad=40)).indice
        self.assertGreater(muchas, pocas)

    def test_migracion_sube_el_indice(self):
        sin = evaluar(escenario_base(migracion=False)).indice
        con = evaluar(escenario_base(migracion=True)).indice
        self.assertGreater(con, sin)

    def test_indice_en_rango(self):
        r = evaluar(escenario_base())
        self.assertGreaterEqual(r.indice, 0)
        self.assertLessEqual(r.indice, 100)

    def test_categorias_por_umbral(self):
        self.assertEqual(categoria(80), "critico")
        self.assertEqual(categoria(60), "alto")
        self.assertEqual(categoria(40), "moderado")
        self.assertEqual(categoria(10), "bajo")

    def test_recomendacion_de_dispersion_en_riesgo_alto(self):
        r = evaluar(escenario_base(masa_ave_kg=4.0, cantidad=30,
                                   altura_m=30, fase="despegue",
                                   velocidad_kmh=290, migracion=True,
                                   hora="amanecer", habitat="humedal"))
        self.assertTrue(any("Retrasar" in rec for rec in r.recomendaciones))

    def test_datos_invalidos(self):
        with self.assertRaises(ValueError):
            evaluar(escenario_base(masa_ave_kg=0))
        with self.assertRaises(ValueError):
            evaluar(escenario_base(cantidad=0))
        with self.assertRaises(ValueError):
            evaluar(escenario_base(fase="vuela"))
        with self.assertRaises(ValueError):
            evaluar(escenario_base(habitat="playa"))


if __name__ == "__main__":
    unittest.main()
