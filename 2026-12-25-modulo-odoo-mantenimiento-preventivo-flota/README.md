# Módulo Odoo de mantenimiento preventivo de flota

Proyecto de **aprendizaje de Odoo** (Carlos lo aprendió en la UCI y está
comenzando proyectos): un módulo pequeño pero completo para programar el
mantenimiento preventivo de embarcaciones y avisar antes de que una tarea
crítica venza.

## Qué accidente ayuda a evitar

Un mantenimiento vencido —aceite, filtros, bomba de achique, extintores,
balsas salvavidas— puede convertirse en fallo de motor, inundación o equipo
de seguridad inservible en el peor momento. El módulo calcula el estado de
cada tarea por **fecha** y por **horas de motor**, y marca `vencido`,
`próximo` u `ok` para que nada crítico se pase por alto.

## Qué incluye

- `__manifest__.py` — manifiesto del módulo (depende solo de `base`).
- `models/mantenimiento.py` — modelos `flota.embarcacion` y
  `flota.mantenimiento.preventivo`, más la lógica pura de cálculo
  (`calcular_estado`, `proxima_fecha`, `horas_limite`) separada para poder
  probarla sin Odoo.
- `views/mantenimiento_views.xml` — vistas lista, formulario y búsqueda,
  acciones y menús.
- `security/ir.model.access.csv` — permisos para usuarios internos.
- `data/datos_ejemplo.xml` — dos embarcaciones y tareas de ejemplo (demo).
- `demo.py` — demo ejecutable sin Odoo que prueba la lógica con datos de
  ejemplo y comprueba los resultados con `assert`.

## Cómo ejecutarlo

Demo de la lógica (sin instalar Odoo):

```bash
python3 demo.py
```

Salida esperada (resumen): una tarea vencida por horas, una próxima por
fecha y una en regla, y al final `Todas las comprobaciones pasaron.`

Instalación en Odoo: copia esta carpeta a la ruta de addons de tu Odoo,
actualiza la lista de aplicaciones e instala «Mantenimiento preventivo de
flota». Los datos de ejemplo se cargan como datos demo.

## Ejemplo

Una bomba de achique revisada hace 80 días con intervalo de 90 días y
480 h de motor frente a un límite de 500 h queda en estado `próximo`
(aviso a 15 días o 25 h), antes de vencer.

> Nota honesta: es un proyecto de aprendizaje, no un sistema certificado de
> gestión de seguridad marítima; no sustituye el plan de mantenimiento del
> fabricante ni las inspecciones oficiales.
