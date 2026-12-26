# -*- coding: utf-8 -*-
"""Inventario de equipos de seguridad y repuestos.

La lógica de cálculo (``calcular_estado`` y compañía) es Python puro y se
puede probar sin Odoo con ``demo.py``; los modelos de Odoo solo se definen
cuando el módulo corre dentro de Odoo.

Un equipo de seguridad no sirve si falta cuando se necesita o si ya venció:
chalecos salvavidas, extintores, bengalas, botiquines o un repuesto crítico
de la bomba de achique. El módulo marca cada artículo como ``vencido``,
``bajo_minimo``, ``por_vencer`` u ``ok`` según su stock frente al mínimo y
su fecha de vencimiento / próxima inspección.
"""
from datetime import date

DIAS_AVISO = 30  # avisar cuando el vencimiento esté a estos días o menos


def faltante_para_minimo(stock, stock_minimo):
    """Unidades que faltan para volver al stock mínimo (0 si alcanza)."""
    return max(0, (stock_minimo or 0) - (stock or 0))


def sugerencia_reposicion(stock, stock_minimo):
    """Unidades a pedir para quedar en el doble del mínimo.

    Pedir solo hasta el mínimo deja el almacén otra vez al límite al primer
    consumo; el doble del mínimo es una regla sencilla de práctica.
    """
    if not stock_minimo:
        return 0
    return max(0, 2 * stock_minimo - (stock or 0))


def dias_para_vencer(hoy, fecha_vencimiento):
    """Días hasta el vencimiento (negativo si ya venció, None si no hay)."""
    if not fecha_vencimiento:
        return None
    return (fecha_vencimiento - hoy).days


def calcular_estado(hoy, stock, stock_minimo, fecha_vencimiento,
                    dias_aviso=DIAS_AVISO):
    """Devuelve (estado, motivo): vencido|bajo_minimo|por_vencer|ok.

    Prioridad: primero lo vencido (inservible aunque haya stock), después
    el stock por debajo del mínimo, después el vencimiento cercano.
    """
    dias = dias_para_vencer(hoy, fecha_vencimiento)
    if dias is not None and dias < 0:
        return "vencido", "venció el %s (hace %d días)" % (
            fecha_vencimiento.isoformat(), -dias)
    faltante = faltante_para_minimo(stock, stock_minimo)
    if faltante:
        return "bajo_minimo", "stock %s por debajo del mínimo %s (faltan %s)" % (
            stock, stock_minimo, faltante)
    if dias is not None and dias <= dias_aviso:
        return "por_vencer", "vence el %s (en %d días)" % (
            fecha_vencimiento.isoformat(), dias)
    return "ok", "en regla"


try:
    from odoo import api, fields, models
except ImportError:  # fuera de Odoo solo se usa la lógica pura (demo.py)
    api = fields = models = None


if models is not None:

    class Ubicacion(models.Model):
        _name = "inventario.ubicacion"
        _description = "Ubicación del almacén / embarcación / aeronave"

        name = fields.Char("Nombre", required=True)
        tipo = fields.Selection(
            [("almacen", "Almacén"), ("embarcacion", "Embarcación"),
             ("aeronave", "Aeronave"), ("taller", "Taller"),
             ("otro", "Otro")],
            string="Tipo", default="almacen")
        equipo_ids = fields.One2many(
            "inventario.equipo.seguridad", "ubicacion_id",
            string="Equipos y repuestos")

    class EquipoSeguridad(models.Model):
        _name = "inventario.equipo.seguridad"
        _description = "Equipo de seguridad o repuesto"
        _order = "estado, fecha_vencimiento"

        name = fields.Char("Artículo", required=True)
        codigo = fields.Char("Código / referencia")
        categoria = fields.Selection(
            [("salvavidas", "Salvavidas / flotación"),
             ("incendio", "Contra incendio"),
             ("senalizacion", "Señalización / bengalas"),
             ("medico", "Médico / botiquín"),
             ("repuesto", "Repuesto crítico"),
             ("otro", "Otro")],
            string="Categoría", default="otro", required=True)
        ubicacion_id = fields.Many2one(
            "inventario.ubicacion", string="Ubicación", required=True,
            ondelete="cascade")
        criticidad = fields.Selection(
            [("baja", "Baja"), ("media", "Media"), ("alta", "Alta"),
             ("critica", "Crítica (seguridad)")],
            string="Criticidad", default="media", required=True)
        stock = fields.Integer("Stock actual", default=0)
        stock_minimo = fields.Integer("Stock mínimo", default=1)
        fecha_vencimiento = fields.Date(
            "Vencimiento / próxima inspección",
            help="Vacío si el artículo no vence")
        responsable_id = fields.Many2one("res.users", string="Responsable")
        notas = fields.Text("Notas")

        estado = fields.Selection(
            [("ok", "En regla"), ("por_vencer", "Por vencer"),
             ("bajo_minimo", "Bajo el mínimo"), ("vencido", "Vencido")],
            string="Estado", compute="_compute_estado", store=True)
        motivo = fields.Char("Motivo", compute="_compute_estado")
        faltante = fields.Integer(
            "Faltante para el mínimo", compute="_compute_estado", store=True)
        a_reponer = fields.Integer(
            "Sugerencia de reposición", compute="_compute_estado", store=True)

        @api.depends("stock", "stock_minimo", "fecha_vencimiento")
        def _compute_estado(self):
            for equipo in self:
                estado, motivo = calcular_estado(
                    date.today(), equipo.stock, equipo.stock_minimo,
                    equipo.fecha_vencimiento)
                equipo.estado = estado
                equipo.motivo = motivo
                equipo.faltante = faltante_para_minimo(
                    equipo.stock, equipo.stock_minimo)
                equipo.a_reponer = sugerencia_reposicion(
                    equipo.stock, equipo.stock_minimo)

        def action_registrar_entrada(self):
            """Suma una unidad al stock (entrada rápida de almacén)."""
            for equipo in self:
                equipo.stock += 1
            return True

        def action_registrar_salida(self):
            """Resta una unidad al stock, sin bajar de cero."""
            for equipo in self:
                equipo.stock = max(0, equipo.stock - 1)
            return True
