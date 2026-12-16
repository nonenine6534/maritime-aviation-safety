# Analizador de NOTAM con alertas

**Lenguaje:** Python 3 (solo biblioteca estándar)

## Qué hace

Lee avisos NOTAM (Notice to Air Missions) en un formato simplificado,
extrae aeropuerto, vigencia y texto, clasifica cada aviso por severidad
y genera alertas solo para los aeropuertos de interés (salida, destino y
alternativos) que solapen la ventana planificada del vuelo, ordenadas de
mayor a menor severidad.

## Qué accidente ayuda a evitar

Despegar o aterrizar sin saber que la pista está cerrada, que el ILS/VOR
está fuera de servicio o que hay un peligro de aves activo. Los NOTAM
llegan en texto abreviado y en cantidad; filtrarlos por aeropuerto y
hora, y destacar primero los críticos, reduce el riesgo de pasar por
alto el aviso que importa.

## Formato de entrada

Una línea por NOTAM, campos separados por `|`:

```
ID | AEROPUERTO_ICAO | INICIO_ISO | FIN_ISO | TEXTO
A0123/26 | MUHA | 2026-12-16T08:00 | 2026-12-16T20:00 | RWY 06/24 CLSD
```

Clasificación por palabras clave: pista/aeródromo cerrado y espacio
aéreo prohibido = **CRÍTICA**; ILS/VOR fuera de servicio, peligro de
aves, grúas = **ALTA**; calles de rodaje/plataforma cerradas, luces
fuera de servicio, trabajos en curso = **MEDIA**; el resto = **BAJA**.

## Cómo ejecutarlo

```bash
python3 notam_analyzer.py        # demo con datos de ejemplo
python3 test_notam_analyzer.py   # pruebas automáticas
```

## Ejemplo (salida de la demo)

Vuelo MUHA → MUVR (alternativo MUCC), 2026-12-16 09:00–13:00:

```
Alertas NOTAM para MUHA -> MUVR (alt. MUCC), 2026-12-16 09:00-13:00
  [CRITICA] MUHA A0123/26: Pista cerrada (solapa la ventana del vuelo) vigente 2026-12-16 08:00 -> 2026-12-16 20:00 :: RWY 06/24 CLSD DUE TO WIP
  [ALTA] MUHA A0124/26: ILS fuera de servicio ...
  [ALTA] MUVR B0456/26: Peligro de aves ...
  [MEDIA] MUCC C0789/26: Calle de rodaje cerrada ...
Total: 4 alertas, 1 critica(s).
RECOMENDACION: revisar el plan de vuelo antes de despegar.
```

El NOTAM de KMIA se descarta (no es aeropuerto del vuelo) y el de
corte de hierba también (es de otro día).

> Proyecto de estudio, no una herramienta operacional certificada.
> Parte de la serie diaria de software de seguridad marítima y aérea.
