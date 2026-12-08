// demo.js — escenarios de ejemplo del simulador TCAS
//
// Uso: node demo.js
'use strict';

const { Aeronave, evaluarIntruso, simularEncuentro } = require('./tcas');

function mostrarEscenario(titulo, propio, intruso) {
  console.log('\n=== ' + titulo + ' ===');
  const aviso = evaluarIntruso(propio, intruso);
  console.log('Tau: ' + (isFinite(aviso.tau) ? aviso.tau.toFixed(1) + ' s' : 'sin acercamiento'));
  console.log('Separación vertical prevista en CPA: ' + Math.round(aviso.separacion) + ' pies');
  console.log('Aviso: ' + aviso.tipo + ' — ' + aviso.mensaje);
}

// Escenario 1: frente a frente, misma altitud -> RA de ascenso/descenso.
mostrarEscenario(
  '1. Frente a frente, misma altitud (10 000 pies)',
  new Aeronave({ id: 'PROPIO', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 }),
  new Aeronave({ id: 'INTRUSO-1', x: 5, y: 0, altitud: 10000, velVertical: 0, vx: -250, vy: 0 })
);

// Escenario 2: intruso 300 pies por encima, descendiendo hacia nosotros.
mostrarEscenario(
  '2. Intruso por encima descendiendo (10 300 pies, -1000 pies/min)',
  new Aeronave({ id: 'PROPIO', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 }),
  new Aeronave({ id: 'INTRUSO-2', x: 5, y: 0, altitud: 10300, velVertical: -1000, vx: -250, vy: 0 })
);

// Escenario 3: intruso lejos y con mucha separación vertical -> sin aviso.
mostrarEscenario(
  '3. Tráfico sin conflicto (2 000 pies por encima)',
  new Aeronave({ id: 'PROPIO', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 }),
  new Aeronave({ id: 'INTRUSO-3', x: 5, y: 0, altitud: 12000, velVertical: 0, vx: -250, vy: 0 })
);

// Escenario 4: simulación completa del encuentro 1, con el RA obedecido.
console.log('\n=== 4. Simulación del encuentro 1 (60 s, paso de 5 s) ===');
console.log('El avión propio obedece el RA en cuanto aparece.');
const propio = new Aeronave({ id: 'PROPIO', x: 0, y: 0, altitud: 10000, velVertical: 0, vx: 250, vy: 0 });
const intruso = new Aeronave({ id: 'INTRUSO-1', x: 5, y: 0, altitud: 10000, velVertical: 0, vx: -250, vy: 0 });
const registro = simularEncuentro(propio, intruso, 60, 5);
for (const r of registro) {
  const tauTxt = isFinite(r.tau) ? r.tau.toFixed(1).padStart(6) + ' s' : '   --  ';
  console.log(
    't=' + String(r.t).padStart(2) + ' s  tau=' + tauTxt +
    '  sep=' + String(r.separacion).padStart(4) + ' pies  ' + r.tipo.padEnd(4) + '  ' + r.mensaje
  );
}
console.log('\nCon el RA obedecido, la separación vertical crece y el conflicto se resuelve.');
