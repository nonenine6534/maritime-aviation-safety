# Monitor de presión de cabina y oxígeno suplementario (TypeScript)

Proyecto diario de seguridad aérea — 2026-12-27.

## Qué hace

Vigila la presurización de un avión a partir de una lectura de cabina
(altitud de vuelo, altitud de cabina, régimen de cambio, ocupantes y
oxígeno disponible) y devuelve:

- **Nivel de alerta**: `normal`, `precaucion`, `alerta` o `critico`,
  con los umbrales típicos de referencia (precaución desde 8 000 ft de
  altitud de cabina, aviso a 10 000 ft, máscaras a 14 000 ft).
- **Detección de descompresión**: si la altitud de cabina sube a más de
  2 000 ft/min por encima de 8 000 ft, se trata como descompresión
  aunque todavía no se alcance el umbral de máscaras.
- **Presión de cabina y diferencial** con la atmósfera estándar (ISA),
  más la función inversa (presión → altitud).
- **Tiempo útil de conciencia (TUC)** estimado según la altitud de
  cabina, con una tabla conservadora de entrenamiento en hipoxia.
- **Minutos de oxígeno suplementario** según volumen disponible,
  ocupantes y flujo por persona, con aviso si quedan menos de 10 min.

## Qué accidente ayuda a evitar

La hipoxia por pérdida de presurización: en una descompresión a
altitud de crucero la tripulación dispone de segundos o pocos minutos
de conciencia útil para ponerse la máscara e iniciar el descenso de
emergencia. Detectar pronto la subida de la altitud de cabina, avisar
de las máscaras y saber cuántos minutos de oxígeno quedan (para
descender a 10 000 ft o menos antes de agotarlo) es lo que separa un
incidente de una tragedia.

> Herramienta educativa. No es aviónica certificada: los umbrales y el
> TUC son valores típicos de referencia y nunca sustituyen los
> procedimientos del fabricante ni de la tripulación.

## Cómo ejecutarlo

Requiere Node.js 22.6+ (ejecuta TypeScript directamente, sin compilar;
en Node 22 puede hacer falta `--experimental-strip-types`, activado por
defecto desde Node 23).

```bash
node demo.ts        # demo con tres escenarios
node --test test.ts # pruebas automáticas
```

## Ejemplo

Escenario de descompresión rápida a 35 000 ft (salida de la demo):

```text
=== 3) Descompresión rápida a 35 000 ft ===
Nivel: CRITICO
Presión de cabina: 32.9 kPa | Diferencial: 9.1 kPa
Máscaras: SÍ | Descenso de emergencia: SÍ | TUC: ~90 s | Oxígeno: ~15.0 min
 - Altitud de cabina 28000 ft: máscaras de oxígeno AHORA.
 - Descompresión: la cabina sube a 9000 ft/min. Máscaras puestas y descenso de emergencia.
 - Tiempo útil de conciencia estimado: ~90 s a esta altitud de cabina.
 - Oxígeno suplementario: ~15.0 min para 150 ocupantes; descender a 10 000 ft o menos antes de agotarlo.
```

## Archivos

- `cabina.ts` — lógica: presión estándar ISA, TUC, oxígeno y evaluación.
- `demo.ts` — demo ejecutable con tres escenarios.
- `test.ts` — pruebas automáticas (`node:test`, sin dependencias).
