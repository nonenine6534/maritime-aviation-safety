# Planificador de combustible de emergencia

Herramienta en **JavaScript** (Node.js, sin dependencias) que calcula el
combustible mínimo de un vuelo y evalúa en ruta si se puede continuar al
destino, hay que desviarse al aeropuerto alternativo o declarar emergencia
por combustible.

## Qué accidente ayuda a evitar

El agotamiento de combustible en vuelo: aviones que, tras esperas por mal
tiempo o desvíos, aterrizan (o no llegan) sin reserva. La planificación
clásica exige llevar, además del viaje, una **contingencia**, combustible
para llegar al **alternativo** y una **reserva final** de espera que nunca
debe consumirse. El punto de decisión es el **bingo fuel**: si al llegar
al destino queda el bingo o menos, hay que desviarse ya para aterrizar en
el alternativo con la reserva final intacta. Este programa hace esas
cuentas y clasifica la situación en `OK`, `PRECAUCION`, `DESVIARSE` o
`EMERGENCIA` (cuando ni aterrizando en destino se conserva la reserva
final, caso de declarar MAYDAY FUEL).

> Herramienta educativa de prevención: no sustituye el manual de
> operaciones ni los cálculos oficiales de despacho de vuelo.

## Cómo ejecutarlo

```bash
node planificador_combustible.js        # demo con datos de ejemplo
node test_planificador_combustible.js   # pruebas automáticas
```

## Ejemplo (salida de la demo)

```text
Plan de combustible (kg):
  Rodaje:        200
  Viaje:         5200
  Contingencia:  260 (5 %)
  Alternativo:   1400
  Reserva final: 1200 (30 min)
  TOTAL mínimo:  8260
  Bingo:         2600

Vuelo normal
  Estado:              OK
  Restante en destino:   4200 kg (~105 min de espera)
  ...
Espera larga por tormenta en destino
  Estado:              EMERGENCIA
  Restante en destino:   1000 kg (~25 min de espera)
  -> Aterrizar en destino consumiría la reserva final: declarar
     emergencia de combustible y pedir prioridad.
```

## Uso como librería

```js
const { combustibleRequerido, evaluarEnVuelo } =
  require("./planificador_combustible");

const plan = {
  combustibleViajeKg: 5200,
  combustibleAlternativoKg: 1400,
  consumoEsperaKgH: 2400,
  rodajeKg: 200,
  // opcionales: contingenciaPct (def. 5), reservaFinalMin (def. 30)
};

console.log(combustibleRequerido(plan).totalKg); // 8260

const r = evaluarEnVuelo({
  ...plan,
  combustibleActualKg: 4700,       // a bordo ahora
  combustibleParaDestinoKg: 2600,  // lo que falta quemar hasta destino
});
console.log(r.estado); // "DESVIARSE"
```

Proyecto diario de seguridad marítima y aérea de
[Carlos Destrades](https://github.com/nonenine6534).
