# Calculadora de riesgo de fatiga de tripulaciones

Herramienta en **JavaScript** (Node.js, sin dependencias) que estima el
riesgo de fatiga de un tripulante de barco —también aplicable a personal
de aviación— y comprueba de forma simplificada los mínimos de descanso
del convenio STCW.

## Qué accidente ayuda a evitar

La fatiga es un factor en colisiones, varadas y errores de guardia: un
oficial que lleva muchas horas despierto, durmió poco y entra de guardia
en el valle circadiano de madrugada (02:00–06:00) reacciona peor y puede
quedarse dormido en el puente. Esta calculadora puntúa ese riesgo de
0 a 100 combinando cinco factores transparentes —déficit de sueño en
24 h, tiempo continuo despierto, carga de servicio, guardias nocturnas
consecutivas y valle circadiano— y lo clasifica en `BAJO`, `MODERADO`,
`ALTO` o `CRITICO`, con una recomendación para cada nivel. Además verifica
los mínimos STCW de descanso: **10 h en cualquier periodo de 24 h** y
**77 h en cualquier periodo de 7 días**.

> Herramienta educativa de prevención: no sustituye los sistemas
> oficiales de gestión de la fatiga ni la normativa aplicable.

## Cómo ejecutarlo

```bash
node riesgo_fatiga.js        # demo con datos de ejemplo
node test_riesgo_fatiga.js   # 12 pruebas automáticas
```

## Ejemplo (salida de la demo)

```text
Oficial descansado, guardia de mañana
  Riesgo: 0/100 (BAJO)
  ...
Marinero tras varias guardias nocturnas
  Riesgo: 47/100 (MODERADO)
  Factores: deficitSueno=20, tiempoDespierto=12, cargaServicio=3,
            guardiasNocturnas=12, valleCircadiano=0
  Descanso STCW: cumple
  ...
Tripulante agotado en guardia de madrugada
  Riesgo: 100/100 (CRITICO)
  Descanso STCW: NO cumple
    - Descanso en 24 h insuficiente: 6 h (mínimo STCW: 10 h)
    - Descanso en 7 días insuficiente: 60 h (mínimo STCW: 77 h)
```

## Uso como librería

```js
const { evaluarFatiga, verificarDescansoSTCW } =
  require("./riesgo_fatiga");

const r = evaluarFatiga({
  horasSueno24h: 5.5,     // sueño en las últimas 24 h
  horasDespierto: 16,     // horas continuas despierto
  horasServicio24h: 13,   // horas de servicio en 24 h
  guardiasNocturnas: 3,   // guardias nocturnas consecutivas
  horaInicioGuardia: 0,   // hora local de inicio (0-23)
});
console.log(r.puntuacion, r.nivel); // 47 "MODERADO"

console.log(verificarDescansoSTCW({ descanso24h: 10, descanso7d: 77 }));
// { cumple: true, infracciones: [] }
```

Proyecto diario de seguridad marítima y aérea de
[Carlos Destrades](https://github.com/nonenine6534).
