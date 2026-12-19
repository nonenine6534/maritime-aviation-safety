"""Pruebas automáticas: python3 -m unittest -v"""

import unittest

from checklist_puente import ListaVerificacion, lista_llegada_puerto, lista_salida_puerto


class TestListaVerificacion(unittest.TestCase):
    def test_critico_pendiente_bloquea_la_operacion(self):
        lista = lista_salida_puerto()
        self.assertFalse(lista.lista_para_operar())
        self.assertEqual(len(lista.pendientes_criticos()), 6)

    def test_completar_todo_permite_operar(self):
        lista = lista_llegada_puerto()
        for item in lista.items:
            lista.completar(item.codigo, responsable="Oficial")
        self.assertTrue(lista.lista_para_operar())
        self.assertEqual(lista.porcentaje(), 100.0)
        self.assertEqual(lista.pendientes(), [])

    def test_no_critico_pendiente_no_bloquea(self):
        lista = ListaVerificacion("Prueba")
        lista.agregar("A-01", "Crítico", critico=True)
        lista.agregar("A-02", "Normal")
        lista.completar("A-01")
        self.assertTrue(lista.lista_para_operar())
        self.assertEqual(lista.porcentaje(), 50.0)

    def test_desmarcar_vuelve_a_bloquear(self):
        lista = lista_salida_puerto()
        for item in lista.items:
            lista.completar(item.codigo)
        lista.desmarcar("COM-01")
        self.assertFalse(lista.lista_para_operar())
        self.assertIn("COM-01", lista.informe())

    def test_codigo_duplicado_rechazado(self):
        lista = ListaVerificacion("Prueba")
        lista.agregar("A-01", "Uno")
        with self.assertRaises(ValueError):
            lista.agregar("A-01", "Otro")

    def test_item_inexistente_lanza_error(self):
        lista = lista_salida_puerto()
        with self.assertRaises(KeyError):
            lista.completar("XXX-99")

    def test_lista_vacia_esta_lista(self):
        lista = ListaVerificacion("Vacía")
        self.assertEqual(lista.porcentaje(), 100.0)
        self.assertTrue(lista.lista_para_operar())

    def test_responsable_queda_registrado(self):
        lista = lista_salida_puerto()
        lista.completar("GOB-01", responsable="Capitán")
        self.assertIn("Capitán", lista.informe())


if __name__ == "__main__":
    unittest.main()
