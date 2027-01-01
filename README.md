# maritime-aviation-safety

Daily safety software projects for ships and aircraft — collision avoidance, alerts and accident prevention. Un proyecto nuevo cada día.

## Proyectos

| Fecha | Proyecto | Lenguaje | Descripción |
|---|---|---|---|
| 2026-12-07 | [Alarma de colisión CPA/TCPA para barcos](2026-12-07-alarma-colision-cpa-tcpa/) | Python | Calcula CPA y TCPA entre buques y avisa antes de una colisión. |
| 2026-12-08 | [Simulador de aviso de resolución tipo TCAS](2026-12-08-simulador-tcas-resolucion/) | JavaScript | Detecta conflictos entre aeronaves y emite avisos TA/RA tipo TCAS. |
| 2026-12-09 | [Detector de anomalías en datos AIS](2026-12-09-detector-anomalias-ais/) | C++ | Detecta posiciones imposibles, MMSI duplicados y silencios AIS en datos de buques. |
| 2026-12-10 | [Monitor de envolvente de vuelo](2026-12-10-monitor-envolvente-vuelo/) | Python | Vigila velocidad, ángulo de ataque, factor de carga, altitud y Mach, con velocidad de pérdida ajustada por peso, flaps y g. |
| 2026-12-11 | [Rutas meteorológicas seguras para buques](2026-12-11-rutas-meteorologicas-seguras/) | JavaScript | Planifica la ruta marítima más segura entre puertos penalizando el riesgo meteorológico y descartando tramos impracticables. |
| 2026-12-12 | [Verificador de separación por turbulencia de estela](2026-12-12-verificador-separacion-turbulencia-estela/) | C++ | Comprueba la distancia mínima segura detrás de otro avión según su categoría de estela y cuánto alejarse o esperar si no se cumple. |
| 2026-12-13 | [Predictor de deriva de hombre al agua](2026-12-13-predictor-deriva-hombre-al-agua/) | Python | Estima el datum y el área de búsqueda de una persona caída al mar según la corriente y el viento. |
| 2026-12-14 | [Alerta de incursión en pista](2026-12-14-alerta-incursion-pista/) | JavaScript | Detecta ocupación sin autorización y entradas previstas en pista antes de una colisión en tierra. |
| 2026-12-15 | [Monitor de esfuerzo del casco](2026-12-15-monitor-esfuerzo-casco/) | C++ | Convierte lecturas de galgas en cubierta y quilla en esfuerzo del casco, detecta quebranto/arrufo y avisa antes de llegar al límite elástico del acero. 
| 2026-12-16 | [Analizador de NOTAM con alertas](2026-12-16-analizador-notam-alertas/) | Python | Filtra NOTAM por aeropuerto y ventana de vuelo y alerta por severidad (pista cerrada, ILS fuera de servicio, peligro de aves). |
| 2026-12-17 | [Asesor de reglas COLREGs](2026-12-17-asesor-reglas-colregs/) | JavaScript | Clasifica encuentros entre buques según las reglas COLREGs 13, 14, 15/17 y 19 e indica quién debe ceder el paso. |
| 2026-12-18 | [Monitor de estabilidad en aproximación](2026-12-18-monitor-estabilidad-aproximacion/) | C++ | Evalúa si la aproximación final está estabilizada en la puerta de 1000 ft (IMC) / 500 ft (VMC) y recomienda motor y al aire listando las desviaciones. |
| 2026-12-19 | [Listas de verificación de seguridad para puente de mando](2026-12-19-listas-verificacion-puente-mando/) | Python | Checklists por fase del viaje que bloquean la operación si falta un ítem crítico de seguridad. |
| 2026-12-20 | [Planificador de combustible de emergencia](2026-12-20-planificador-combustible-emergencia/) | JavaScript | Calcula el combustible mínimo (viaje, contingencia, alternativo y reserva final) y el bingo fuel para decidir si continuar, desviarse o declarar emergencia. |
| 2026-12-21 | [Detector de aguas someras por sonda](2026-12-21-detector-aguas-someras-sonda/) | C++ | Calcula el resguardo bajo la quilla desde la ecosonda, detecta el fondo que se hace somero y avisa con minutos de antelación para evitar la varada. |
| 2026-12-22 | [Índice de riesgo de impacto de aves](2026-12-22-indice-riesgo-impacto-aves/) | Python | Índice 0-100 de riesgo de bird strike por masa, bandada, altura, fase, velocidad, migración, hora y hábitat, con recomendaciones operativas. |
| 2026-12-23 | [Calculadora de riesgo de fatiga de tripulaciones](2026-12-23-calculadora-riesgo-fatiga-tripulaciones/) | JavaScript | Estima el riesgo de fatiga de un tripulante (0-100) y comprueba los mínimos de descanso STCW. 
| 2026-12-24 | [Calculadora de carga y centrado de avión](2026-12-24-calculadora-carga-centrado-avion/) | C++ | Comprueba pesos máximos y centro de gravedad (ZFW/TOW/LW) antes del despegue. |
| 2026-12-25 | [Módulo Odoo de mantenimiento preventivo de flota](2026-12-25-modulo-odoo-mantenimiento-preventivo-flota/) | Python (Odoo) | Programa el mantenimiento preventivo de embarcaciones por fecha y horas de motor y avisa antes de que venza una tarea crítica. |
| 2026-12-26 | [Módulo Odoo de inventario de equipos de seguridad y repuestos](2026-12-26-modulo-odoo-inventario-equipos-seguridad-repuestos/) | Python (Odoo) | Controla stock mínimo y vencimiento de chalecos, extintores, bengalas y repuestos críticos, con sugerencia de reposición. |
| 2026-12-27 | [Monitor de presión de cabina y oxígeno suplementario](2026-12-27-monitor-presion-cabina-oxigeno/) | TypeScript | Vigila la altitud de cabina, detecta descompresiones, estima el tiempo útil de conciencia y los minutos de oxígeno. |
| 2026-12-28 | [Monitor de escora y balanceo con aviso de vuelco](2026-12-28-monitor-escora-balanceo-vuelco/) | Python | Estima el periodo natural de balanceo y el margen hasta el ángulo de inundación, y avisa de GM bajo, buque «duro» y balanceo sincrónico antes del vuelco. |
| 2026-12-29 | [Detector de cizalladura de viento (windshear)](2026-12-29-detector-cizalladura-viento/) | JavaScript | Detecta cizalladura y microburst en despegue y aterrizaje por pérdida de viento de frente y corriente descendente, y recomienda frustrar, escapar o demorar el despegue. |
| 2026-12-30 | [Alarma de inundación de compartimentos con estimación de escora](2026-12-30-alarma-inundacion-compartimentos/) | C++ | Estima el caudal de una vía de agua, la escora tras avería y el tiempo hasta el estado crítico para actuar antes del vuelco.  |
| 2026-12-31 | [Verificador de distancia de despegue y aterrizaje en pista contaminada](2026-12-31-verificador-distancia-pista-contaminada/) | TypeScript | Corrige la distancia de despegue/aterrizaje por estado de pista (RWYCC), viento, pendiente y masa, y avisa si no cabe en la pista disponible. |
| 2027-01-01 | [Calculadora de ventana de marea y resguardo bajo quilla (UKC)](2027-01-01-ventana-marea-resguardo-quilla/) | Python | Ventanas seguras de entrada a puerto según marea, calado y squat, para evitar varadas. |

