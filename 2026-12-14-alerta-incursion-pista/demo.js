'use strict';

/** Demo: tres escenas en la pista 06 de un aeropuerto ficticio. */

const { evaluate } = require('./incursion');

const runway = { id: '06', lengthM: 3000, widthM: 45 };

function show(title, traffic) {
  const { status, alerts } = evaluate(runway, traffic);
  console.log(`\n${title}`);
  console.log(`  Estado: ${status}`);
  if (alerts.length === 0) console.log('  Sin alertas: pista libre o uso correcto.');
  for (const a of alerts) {
    console.log(`  [${a.severity.toUpperCase()}] ${a.code}: ${a.message}`);
  }
}

// 1) Uso correcto: un avión despega y otro espera fuera de pista, detenido.
show('Escena 1 — despegue normal', [
  { id: 'CU123', type: 'aircraft', x: 400, y: 0, vx: 60, vy: 0, clearance: 'takeoff' },
  { id: 'CU456', type: 'aircraft', x: 200, y: -90, vx: 0, vy: 0, clearance: 'none' },
]);

// 2) Incursión clásica: un vehículo cruza sin autorización mientras
//    un avión aterriza (ya dentro del rectángulo de pista).
show('Escena 2 — vehículo cruza sin autorización con avión aterrizando', [
  { id: 'CU789', type: 'aircraft', x: 900, y: 0, vx: 70, vy: 0, clearance: 'land' },
  { id: 'VEH-2', type: 'vehicle', x: 1500, y: 5, vx: 0, vy: 8, clearance: 'none' },
]);

// 3) Alerta temprana: un avión en rodaje se dirige a la pista sin
//    autorización y entrará en unos segundos; otro está alineado.
show('Escena 3 — entrada prevista sin autorización', [
  { id: 'CU321', type: 'aircraft', x: 100, y: 0, vx: 0, vy: 0, clearance: 'lineup' },
  { id: 'CU654', type: 'aircraft', x: 1200, y: -120, vx: 0, vy: 10, clearance: 'none' },
]);
