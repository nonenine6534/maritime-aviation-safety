# Listas de verificación de seguridad para puente de mando

Proyecto diario de seguridad marítima (2026-12-19), en **Python** sin
dependencias externas.

## Qué hace

Gestiona listas de verificación (checklists) por fase del viaje —salida
de puerto, llegada, etc.— distinguiendo ítems **críticos** de ítems
normales. Una lista solo autoriza operar cuando **ningún ítem crítico**
queda sin comprobar; el informe muestra el porcentaje completado, quién
marcó cada ítem y qué críticos faltan.

## Qué accidente ayuda a evitar

Muchos accidentes marítimos empiezan con una omisión: salir sin probar
el gobierno o la propulsión, sin comunicaciones VHF, sin revisar el
parte meteorológico o con la tripulación incompleta. Las listas de
verificación son una práctica estándar de gestión de seguridad (ISM) y
este programa las convierte en una barrera explícita: si falta un
crítico, el resultado es «NO operar» y dice exactamente cuál falta.

## Cómo ejecutarlo

```bash
python3 checklist_puente.py   # demo con datos de ejemplo
python3 -m unittest -v        # pruebas automáticas (8 pruebas)
```

## Ejemplo con datos de prueba

La demo simula una salida de puerto donde la tripulación completa todo
menos la prueba del VHF (`COM-01`, crítico):

```text
== Salida de puerto — 87.5% completado ==
[x] GOB-01: Gobierno comprobado (timón a babor y estribor) (Oficial de guardia)
...
[ ] COM-01: VHF probado en canal 16 y canal de trabajo CRÍTICO
RESULTADO: NO operar, críticos pendientes: COM-01
```

Tras probar el VHF y marcarlo, la lista llega al 100% y autoriza la
salida. La demo también recorre una lista de llegada a puerto completa.

## Estructura

- `checklist_puente.py` — modelo `Item`/`ListaVerificacion`, listas de
  ejemplo (salida y llegada) y demo ejecutable.
- `test_checklist_puente.py` — 8 pruebas con `unittest`: bloqueo por
  críticos, desmarcar, duplicados, ítems inexistentes y registro del
  responsable.

> Proyecto educativo de prevención de accidentes; no sustituye los
> procedimientos oficiales de seguridad de ningún buque.
