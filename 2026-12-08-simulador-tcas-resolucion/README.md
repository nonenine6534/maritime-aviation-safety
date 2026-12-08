# Simulador de aviso de resolución tipo TCAS

Simulador simplificado (didáctico) del sistema anticolisión TCAS II:
detecta conflictos entre dos aeronaves y emite avisos de tráfico (TA)
y avisos de resolución (RA) con la maniobra vertical que evita la colisión.

## Qué accidente ayuda a evitar

La **colisión en el aire** (mid-air collision) entre dos aeronaves que
vuelan hacia el mismo punto a la misma altitud.

## Cómo funciona

Para cada intruso se calculan:

- **tau**: tiempo estimado hasta el punto de máximo acercamiento (CPA),
  a partir de la distancia horizontal y la velocidad de cierre.
- **Separación vertical prevista en el CPA**, proyectando las altitudes
  con las velocidades verticales de ambas aeronaves.

Reglas de aviso (umbrales simplificados, valores típicos de TCAS II):

| Condición | Aviso |
|---|---|
| tau < 40 s y separación prevista < 600 pies | **TA** — "TRAFFIC, TRAFFIC" (vigilar) |
| tau < 25 s y separación prevista < 600 pies | **RA** — maniobra obligatoria |
| En cualquier otro caso | Sin conflicto |

El sentido del RA se elige para **alejarse del intruso**: si el intruso
está por encima se ordena `DESCEND`, si está por debajo se ordena
`CLIMB`, a 1500 pies/min. El simulador puede aplicar el RA y comprobar
que la separación vertical crece hasta resolver el conflicto.

> Nota: es una versión didáctica. El algoritmo real de TCAS II es mucho
> más complejo (sensores, coordinación entre aeronaves, zonas de altitud).

## Archivos

- `tcas.js` — lógica del simulador (sin dependencias).
- `demo.js` — 4 escenarios de ejemplo con salida por consola.
- `test.js` — 7 pruebas automáticas.

## Cómo ejecutarlo

Requiere [Node.js](https://nodejs.org/) 18 o superior. No hay
dependencias que instalar.

```bash
node demo.js   # escenarios de ejemplo
node test.js   # pruebas automáticas
```

## Ejemplo

Escenario: dos aviones frente a frente a 10 000 pies, a 5 millas
náuticas, cerrando a 500 nudos.

```
t= 0 s  tau=  36.0 s  sep=   0 pies  TA    TRAFFIC, TRAFFIC
t=15 s  tau=  21.0 s  sep=   0 pies  RA    CLIMB, CLIMB — ascender a 1500 pies/min
t=35 s  tau=   1.0 s  sep= 525 pies  RA    CLIMB, CLIMB
t=40 s  tau=   --     sep= 625 pies  NONE  Sin conflicto
```

El RA aparece cuando tau baja de 25 s; al obedecerlo, la separación
vertical crece y el conflicto se resuelve antes del cruce.

## Pruebas

`node test.js` corre 7 pruebas que cubren:

1. Frente a frente a la misma altitud genera RA.
2. Intruso por encima genera RA de descenso.
3. Intruso por debajo genera RA de ascenso.
4. Tau entre 25 y 40 s genera TA, no RA.
5. Separación vertical de 2000 pies no genera aviso.
6. Aeronaves que se alejan no generan aviso.
7. Obedecer el RA evita la colisión frontal.
