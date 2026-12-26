# Módulo Odoo de inventario de equipos de seguridad y repuestos

Proyecto de **aprendizaje de Odoo** (Carlos lo aprendió en la UCI y está
comenzando proyectos): un módulo pequeño pero completo para controlar el
stock mínimo y el vencimiento de los equipos de seguridad y repuestos
críticos de una embarcación, una aeronave o un almacén.

## Qué accidente ayuda a evitar

Un chaleco con la inspección vencida, extintores que faltan, bengalas
caducadas o no tener el repuesto de la bomba de achique se descubre justo
cuando ya es tarde. El módulo marca cada artículo como `vencido`,
`bajo_minimo`, `por_vencer` u `ok` —en ese orden de prioridad— y sugiere
cuántas unidades reponer, para renovar y comprar antes de la emergencia.

## Qué incluye

- `__manifest__.py` — manifiesto del módulo (depende solo de `base`).
- `models/inventario.py` — modelos `inventario.ubicacion` e
  `inventario.equipo.seguridad`, más la lógica pura de cálculo
  (`calcular_estado`, `faltante_para_minimo`, `sugerencia_reposicion`)
  separada para poder probarla sin Odoo.
- `views/inventario_views.xml` — vistas lista, formulario y búsqueda,
  acciones y menús, con colores según el estado.
- `security/ir.model.access.csv` — permisos para usuarios internos.
- `data/datos_ejemplo.xml` — ubicaciones y artículos de ejemplo (demo):
  chalecos vencidos, extintores bajo el mínimo, bengalas por vencer.
- `demo.py` — demo ejecutable sin Odoo que prueba la lógica con datos de
  ejemplo y comprueba los resultados con `assert`.

## Cómo ejecutarlo

Demo de la lógica (sin instalar Odoo):

```bash
python3 demo.py
```

Salida esperada (resumen): un artículo vencido, uno bajo el mínimo, uno
por vencer y dos en regla, y al final `Todas las comprobaciones pasaron.`

Instalación en Odoo: copia esta carpeta a la ruta de addons de tu Odoo,
actualiza la lista de aplicaciones e instala «Inventario de equipos de
seguridad y repuestos». Los datos de ejemplo se cargan como datos demo.

## Ejemplo

Extintores CO2 con stock 2 y mínimo 6 quedan en `bajo_minimo` (faltan 4);
la sugerencia de reposición es pedir 10, para quedar en el doble del
mínimo y no otra vez al límite al primer consumo. Los chalecos, aunque
hay 12 con mínimo 10, quedan `vencido` porque su inspección venció el
2026-11-30: lo vencido manda sobre el stock.

> Nota honesta: es un proyecto de aprendizaje, no un sistema certificado
> de gestión de seguridad; no sustituye las inspecciones oficiales ni el
> inventario reglamentario de equipos de salvamento.
