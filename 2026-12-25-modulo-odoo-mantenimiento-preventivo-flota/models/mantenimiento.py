# -*- coding: utf-8 -*-
"""Mantenimiento preventivo de flota.

La lógica de cálculo (``calcular_estado`` y compañía) es Python puro y se
puede probar sin Odoo con ``demo.py``; los modelos de Odoo solo se definen
cuando el módulo corre dentro de Odoo.
"""
from datetime import date, timedelta

DIAS_AVISO = 15    # avisar cuando falten estos días o menos
HORAS_AVISO = 25   # avisar cuando falten estas horas de motor o menos


def proxima_fecha(ultima_fecha, intervalo_dias):
    """Fecha en que vence la tarea según el intervalo en días."""
    if not ultima_fecha or not intervalo_dias:
        return None
    return ultima_fecha + timedelta(days=intervalo_dias)


def horas_limite(horas_ultimo, intervalo_horas):
    """Horas de motor a las que vence la tarea (None si no aplica)."""
    if intervalo_horas in (None, 0):
        return None
    return (horas_ultimo or 0) + intervalo_horas


def calcular_estado(hoy, fecha_limite, horas_actuales, limite_horas,
                    dias_aviso=DIAS_AVISO, horas_aviso=HORAS_AVISO):
    """Devuelve ('vencido'|'proximo'|'ok', motivo) según fecha y horas.

    Vence lo primero que se cumpla: la fecha límite o las horas de motor.
    """
    if fecha_limite and hoy > fecha_limite:
        return "vencido", "venció por fecha el %s" % fecha_limite.isoformat()
    if limite_horas is not None and horas_actuales >= limite_horas:
        return "vencido", "venció por horas de motor (%s/%s h)" % (
            horas_actuales, limite_horas)
    if fecha_limite and (fecha_limite - hoy).days <= dias_aviso:
        return "proximo", "vence por fecha el %s" % fecha_limite.isoformat()
    if limite_horas is not None and limite_horas - horas_actuales <= horas_aviso:
        return "proximo", "quedan %s h de motor" % (
            limite_horas - horas_actuales)
    return "ok", "en regla"


try:
    from odoo import api, fields, models
except ImportError:  # fuera de Odoo solo se usa la lógica pura (demo.py)
    api = fields = models = None


if models is not None:

    class Embarcacion(models.Model):
        _name = "flota.embarcacion"
        _description = "Embarcación de la flota"

        name = fields.Char("Nombre", required=True)
        matricula = fields.Char("Matrícula")
        tipo = fields.Selection(
            [("pesquero", "Pesquero"), ("carga", "Carga"),
             ("pasaje", "Pasaje"), ("remolcador", "Remolcador"),
             ("otro", "Otro")],
            string="Tipo", default="otro")
        horas_motor = fields.Float("Horas de motor actuales")
        tarea_ids = fields.One2many(
            "flota.mantenimiento.preventivo", "embarcacion_id",
            string="Tareas preventivas")

    class MantenimientoPreventivo(models.Model):
        _name = "flota.mantenimiento.preventivo"
        _description = "Tarea de mantenimiento preventivo"
        _order = "estado, fecha_limite"

        name = fields.Char("Tarea", required=True)
        embarcacion_id = fields.Many2one(
            "flota.embarcacion", string="Embarcación", required=True,
            ondelete="cascade")
        criticidad = fields.Selection(
            [("baja", "Baja"), ("media", "Media"), ("alta", "Alta"),
             ("critica", "Crítica (seguridad)")],
            string="Criticidad", default="media", required=True)
        intervalo_dias = fields.Integer("Intervalo (días)", default=90)
        intervalo_horas = fields.Float(
            "Intervalo (horas de motor)", default=250.0,
            help="0 = la tarea no vence por horas")
        ultima_fecha = fields.Date("Última realización",
                                   default=fields.Date.today)
        horas_ultimo = fields.Float("Horas de motor en la última vez")
        responsable_id = fields.Many2one("res.users", string="Responsable")
        notas = fields.Text("Notas")

        fecha_limite = fields.Date("Fecha límite",
                                   compute="_compute_limites", store=True)
        limite_horas = fields.Float("Horas límite",
                                    compute="_compute_limites", store=True)
        estado = fields.Selection(
            [("ok", "En regla"), ("proximo", "Próximo a vencer"),
             ("vencido", "Vencido")],
            string="Estado", compute="_compute_estado", store=True)
        motivo = fields.Char("Motivo", compute="_compute_estado")

        @api.depends("ultima_fecha", "intervalo_dias",
                     "horas_ultimo", "intervalo_horas")
        def _compute_limites(self):
            for tarea in self:
                tarea.fecha_limite = proxima_fecha(
                    tarea.ultima_fecha, tarea.intervalo_dias)
                limite = horas_limite(tarea.horas_ultimo,
                                      tarea.intervalo_horas)
                tarea.limite_horas = limite or 0.0

        @api.depends("fecha_limite", "limite_horas",
                     "embarcacion_id.horas_motor")
        def _compute_estado(self):
            for tarea in self:
                estado, motivo = calcular_estado(
                    date.today(), tarea.fecha_limite,
                    tarea.embarcacion_id.horas_motor,
                    tarea.limite_horas or None)
                tarea.estado = estado
                tarea.motivo = motivo

        def action_marcar_realizado(self):
            """Registra la tarea como hecha hoy y reinicia el ciclo."""
            for tarea in self:
                tarea.ultima_fecha = date.today()
                tarea.horas_ultimo = tarea.embarcacion_id.horas_motor
            return True
