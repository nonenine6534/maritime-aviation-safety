# Asesor de reglas COLREGs

Proyecto diario de seguridad marítima (JavaScript, sin dependencias).

## Qué hace

Dado un encuentro entre dos buques de propulsión mecánica — rumbo y
velocidad de cada uno, demora verdadera y distancia al otro buque —
clasifica la situación según el Reglamento Internacional para Prevenir
los Abordajes (COLREGs) e indica quién debe ceder el paso y la maniobra
recomendada:

- **Regla 14** — vuelta encontrada (proa a proa): ambos caen a estribor.
- **Regla 13** — alcance: el buque que alcanza se mantiene apartado.
- **Reglas 15/17** — cruce: cede el que tiene al otro por estribor; el
  otro mantiene rumbo y velocidad, listo para maniobrar si hace falta.
- **Regla 19** — visibilidad reducida: no hay buque que sigue a rumbo;
  velocidad de seguridad y maniobra amplia y temprana.

También devuelve la demora relativa (0° proa, 90° estribor, 180° popa,
270° babor) y un nivel de riesgo orientativo según la distancia.

## Qué accidente ayuda a evitar

Las colisiones entre buques suelen nacer de interpretar mal quién debe
maniobrar. Este asesor sirve como herramienta de estudio y repaso para
oficiales y estudiantes: practicar la clasificación de encuentros hasta
que la respuesta correcta sea inmediata.

> Herramienta educativa. No es una ayuda oficial a la navegación ni
> sustituye el reglamento, el radar/ARPA ni el criterio del oficial de
> guardia. No cubre buques de vela, pesca, capacidad de maniobra
> restringida ni canales angostos (regla 9).

## Cómo ejecutarlo

Requiere Node.js (cualquier versión reciente). Sin instalar nada:

```bash
node demo.js   # tres encuentros de ejemplo
node test.js   # pruebas automáticas
```

## Ejemplo

```js
const { assessEncounter } = require("./colregs");

const r = assessEncounter({
  ownCourseDeg: 0,        // navegamos al norte
  otherCourseDeg: 270,    // el otro navega al oeste
  bearingToOtherDeg: 55,  // y está por nuestro estribor
  distanceNm: 3.1,
  ownSpeedKn: 14,
  otherSpeedKn: 11,
});
// r.situation === "cruce (otro por estribor)"
// r.rule === "15", r.role === "buque que cede el paso"
```

## Archivos

- `colregs.js` — lógica de clasificación (`assessEncounter`).
- `demo.js` — demo ejecutable con datos de ejemplo.
- `test.js` — pruebas automáticas (7 casos).
