# Rutas meteorológicas seguras para buques

Planificador de rutas marítimas en JavaScript (Node.js, sin dependencias)
que busca el camino más **seguro** entre dos puertos, no solo el más corto.

## Qué hace

- Recibe un grafo de puntos de paso, cada uno con su parte meteorológico
  previsto: viento (nudos), altura de ola (metros) y visibilidad (km).
- Calcula un **índice de riesgo** de 0 a 100 por punto, ponderando la ola,
  el viento y la mala visibilidad.
- Busca la ruta con el algoritmo de **Dijkstra**, donde el coste de cada
  tramo es su distancia penalizada por el riesgo: rodear una tormenta
  puede salir "más barato" que atravesarla.
- Los tramos con condiciones extremas (ola > 6 m, viento > 50 kt o
  visibilidad < 0,5 km) se consideran **impracticables** y se descartan.
- Si no existe ninguna ruta practicable, devuelve `null`: la recomendación
  es esperar en puerto.

## Qué accidente ayuda a evitar

Navegar hacia mal tiempo sin valorarlo: daños al casco y a la carga,
pérdida de contenedores, lesiones de la tripulación y, en casos extremos,
zozobra. Es una herramienta de apoyo a la decisión para planificar la
travesía antes de zarpar; no sustituye el criterio del capitán ni los
partes meteorológicos oficiales.

## Cómo ejecutarlo

Requiere Node.js (cualquier versión moderna). Sin instalar nada:

```bash
node demo.js   # travesía de ejemplo La Habana -> Santiago de Cuba
node test.js   # pruebas automáticas (7 pruebas)
```

## Ejemplo

La demo plantea una tormenta (ola de 7 m, viento de 55 kt) sobre Cayo
Santa María, en la ruta directa por la costa norte de Cuba. El
planificador la descarta y desvía el buque por el sur:

```
Ruta segura La Habana -> Santiago de Cuba

  La Habana -> Cienfuegos: 122 millas, riesgo 13.7 (bajo)
  Cienfuegos -> Casilda: 32.8 millas, riesgo 16.3 (bajo)
  Casilda -> Manzanillo: 182.6 millas, riesgo 14.6 (bajo)
  Manzanillo -> Santiago de Cuba: 73.7 millas, riesgo 10.8 (bajo)

Total: 411.1 millas, riesgo máximo 16.3
```

## Archivos

- `rutas.js` — lógica: distancia haversine, índice de riesgo, límites de
  navegabilidad y búsqueda de la ruta segura (Dijkstra).
- `demo.js` — ejemplo ejecutable con datos de prueba.
- `test.js` — pruebas automáticas con `assert` de Node.
