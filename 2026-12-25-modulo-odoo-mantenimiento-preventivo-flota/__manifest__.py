# -*- coding: utf-8 -*-
{
    "name": "Mantenimiento preventivo de flota",
    "version": "1.0",
    "summary": "Programa el mantenimiento preventivo de embarcaciones y "
               "avisa antes de que venza (proyecto de aprendizaje de Odoo)",
    "category": "Operations",
    "author": "Carlos Destrades",
    "license": "LGPL-3",
    "depends": ["base"],
    "data": [
        "security/ir.model.access.csv",
        "views/mantenimiento_views.xml",
    ],
    "demo": [
        "data/datos_ejemplo.xml",
    ],
    "installable": True,
    "application": True,
}
