# -*- coding: utf-8 -*-
{
    "name": "Inventario de equipos de seguridad y repuestos",
    "version": "1.0",
    "summary": "Controla stock mínimo y vencimiento de equipos de seguridad "
               "y repuestos (proyecto de aprendizaje de Odoo)",
    "category": "Operations",
    "author": "Carlos Destrades",
    "license": "LGPL-3",
    "depends": ["base"],
    "data": [
        "security/ir.model.access.csv",
        "views/inventario_views.xml",
    ],
    "demo": [
        "data/datos_ejemplo.xml",
    ],
    "installable": True,
    "application": True,
}
