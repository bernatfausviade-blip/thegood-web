(() => {
// Coordenadas en píxeles del plano de zonificación (DOSSIER FISIO DEFINITIVO, Cortini Studio).
// rects = [x1, y1, x2, y2]   ·   props = [x1, y1, x2, y2, alto(m), color, tipo]
// tipos de prop: box (por defecto) · glass · mirror · round · bed · reformer · rrect

const WHITE = 0xf6f3ee, WOOD = 0xa9835c, WALNUT = 0x5b3f2a, BONE = 0xeee8df, SAND = 0xd6c8b4, CARBON = 0x1c1a18, TAUPE = 0x8a8178;

// Cinco reformers por sala
const reformers = (y1, y2) => [285, 334, 377, 420, 462].map((x) => [x - 13, y1, x + 13, y2, 0.42, SAND, 'reformer']);

// Boxes de la columna derecha: camilla, mueble auxiliar y taburete
const boxCenters = [110, 202, 286, 369];
const boxProps = boxCenters.flatMap((y) => [
  [892, y - 15, 960, y + 15, 0.62, BONE, 'bed'],
  [866, y - 38, 886, y - 12, 0.95, WALNUT],
  [868, y + 14, 884, y + 30, 0.5, TAUPE, 'round'],
]);

const ZONES = [
  {
    id: 'entrada',
    num: '00',
    name: 'Entrada y fachada',
    area: 'Calle Gales · acceso a nivel de calle',
    facade: true,
    tagline: 'Así es como entras.',
    desc: 'La puerta principal está en el centro de la fachada: cristal de dos hojas con perfilería negra, automatizada con sensor y apertura por timbre. A su derecha, el ventanal y el logo retroiluminado; a su izquierda, la ventana de las salas de Pilates.',
    services: ['Puerta de cristal automática con sensor', 'Apertura por timbre', 'Acceso desde la vía pública', 'Recepción justo al entrar'],
    cta: 'Pedir cita',
  },
  {
    id: 'recepcion',
    num: '01',
    name: 'Recepción y sala de espera',
    area: 'Hall · acceso principal',
    color: 0xcfb58f,
    rects: [[512, 398, 632, 668, 'ne']],
    walls: [[632, 541, 632, 668]],   // solo el tramo de pared junto a la entrada
    props: [
      [556, 398, 632, 497, 1.05, WALNUT, 'rrect'],
      [558, 402, 628, 493, 0.05, SAND, 'rrect-top'],
      [597, 548, 618, 566, 0.45, TAUPE],
      [597, 572, 618, 590, 0.45, TAUPE],
      [597, 596, 618, 614, 0.45, TAUPE],
      [597, 620, 618, 638, 0.45, TAUPE],
    ],
    tagline: 'Aquí empieza todo.',
    desc: 'Una entrada luminosa con recepción hecha a medida. Te acogemos, gestionamos tu cita y te acompañamos a tu zona sin esperas incómodas.',
    services: ['Reserva y gestión de citas', 'Valoración inicial', 'Bonos y suscripciones'],
    cta: 'Reservar valoración',
  },
  {
    id: 'boxes',
    num: '02',
    name: 'Boxes de fisioterapia y consulta',
    area: '5 consultas · 7–17 m²',
    color: 0xd6bd99,
    rects: [
      [862, 63, 965, 157],
      [862, 160, 965, 243],
      [862, 247, 965, 325],
      [862, 328, 965, 410],
      // Box 5 (16,7 m², plano definitivo 08.09.2026): arriba a la izquierda del pasillo, con aseo propio
      [693, 63, 768, 128, 's'],
      [678, 128, 815, 222, 'n'],
    ],
    walls: [[678, 128, 693, 128], [768, 128, 815, 128]],   // resto del frente norte del Box 5
    props: [
      ...boxProps,
      [716, 79, 737, 141, 0.62, BONE, 'bed'],        // camilla del Box 5
      [776, 133, 796, 185, 0.76, WALNUT],            // mesa de consulta
      [765, 135, 775, 145, 0.5, TAUPE, 'round'],     // taburetes
      [765, 158, 775, 168, 0.5, TAUPE, 'round'],
      [799, 146, 809, 156, 0.5, TAUPE, 'round'],
      [684, 205, 696, 218, 0.42, WHITE],             // aseo del Box 5: inodoro
      [700, 183, 730, 192, 0.9, SAND],               // y lavabo
    ],
    tagline: 'Tratamiento individual, tecnología de última generación.',
    desc: 'Cuatro boxes y el Box 5, una consulta de 16,7 m² con aseo propio. Espacios privados y silenciosos donde trabajamos desde la terapia manual hasta la tecnología más avanzada.',
    services: [
      'Fisioterapia tradicional y deportiva',
      'Unidad de la mujer · suelo pélvico, pre y post parto',
      'Traumatología de baja invasividad · PRP, ácido hialurónico',
      'Electrólisis percutánea, INDIBA, radiofrecuencia, ecografía',
      'Psicología sanitaria y nutrición deportiva',
    ],
    cta: 'Pedir cita de fisioterapia',
  },
  {
    id: 'pilates',
    num: '03',
    name: 'Salas de Pilates y Barre',
    area: '2 salas · cristalera con perfil negro',
    color: 0xe0c9a6,
    glass: true,
    rects: [
      [237, 348, 512, 503],
      [237, 503, 512, 665],
    ],
    props: [
      // Sala junto a la fachada (sur): Pilates máquina
      ...reformers(572, 660),
      [237, 508, 242, 660, 2.2, 0xcfd8dc, 'mirror'],
      // Sala interior (norte): Barre, con barras de ballet y espejo corrido
      [237, 352, 242, 498, 2.2, 0xcfd8dc, 'mirror'],
      [252, 360, 257, 492, 1.05, WOOD, 'barre'],     // barra junto al espejo
      [270, 355, 500, 360, 1.05, WOOD, 'barre'],     // barra en la pared norte
      [330, 418, 480, 423, 1.05, WOOD, 'barre'],     // barras exentas
      [330, 452, 480, 457, 1.05, WOOD, 'barre'],
      [300, 468, 340, 494, 0.03, SAND],              // esterillas
      [350, 468, 390, 494, 0.03, TAUPE],
      [400, 468, 440, 494, 0.03, SAND],
    ],
    tagline: 'Movimiento consciente en grupos reducidos.',
    desc: 'Dos salas separadas por cristalera con perfilería negra. La que da a la fachada es de Pilates con reformers; la interior es de Barre, con barras de ballet y espejo corrido. Grupos pequeños para que cada sesión esté realmente supervisada.',
    services: ['Pilates máquina (reformer)', 'Pilates suelo', 'Yoga', 'Barre', 'Pilates fitness'],
    cta: 'Reservar clase',
  },
  {
    id: 'funcional',
    num: '04',
    name: 'Zona de entrenamiento y readaptación',
    area: 'Espacio funcional · 77 m²',
    color: 0xc4a47b,
    rects: [[632, 412, 968, 668, 'w']],
    props: [
      // Fila de fuerza funcional (norte)
      [635, 415, 685, 452, 0.9, WALNUT, 'plyo'],
      [692, 415, 743, 452, 0.9, WALNUT, 'plyo'],
      [748, 415, 825, 437, 0.9, CARBON, 'dbrack'],
      // Zona central: racks, multiestación y poleas
      [702, 465, 752, 502, 2.1, CARBON, 'rack'],
      [702, 505, 752, 542, 2.1, CARBON, 'rackbench'],
      [772, 458, 822, 497, 2.2, CARBON, 'multigym'],
      [772, 502, 822, 540, 2.3, CARBON, 'cable'],
      [906, 420, 957, 477, 2.2, CARBON, 'multigym'],
      // Pared este: mancuernas y bancos
      [907, 509, 957, 529, 0.7, CARBON, 'dbrack'],
      [907, 541, 957, 562, 0.45, BONE, 'bench'],
      [907, 573, 957, 594, 0.45, BONE, 'bench'],
      [907, 605, 957, 626, 0.45, BONE, 'bench'],
      [907, 637, 957, 658, 0.7, CARBON, 'dbrack'],
      // Cardio (sur): cintas y bicicletas estáticas
      ...[627, 662, 700].map((x) => [x + 3, 600, x + 31, 665, 1.2, CARBON, 'treadmill']),
      ...[740, 777, 815].map((x) => [x + 9, 604, x + 29, 660, 1.1, CARBON, 'bike']),
    ],
    tagline: 'De la rehabilitación a la vuelta a tu deporte.',
    desc: 'El puente entre el alta y la actividad normal. Cardio, fuerza, racks, multiestación y poleas: entrenas con un plan individual en grupos pequeños, siempre supervisado, y recuperas tu funcionalidad de forma progresiva.',
    services: ['Readaptación deportiva', 'Entrenamiento personal individual', 'Entrenamiento personal en grupos reducidos', 'Zona de cardio y fuerza', 'Prevención de lesiones'],
    cta: 'Reservar entrenamiento',
  },
  {
    id: 'vestuarios',
    num: '05',
    name: 'Vestuarios y baños',
    area: '2 vestuarios · baño adaptado · aseo de personal',
    color: 0xe0d5c3,
    // Plano definitivo 08.09.2026: chicas + WC/baño adaptado, chicos y aseo/vestuario de personal adaptado
    rects: [
      [244, 270, 415, 344],   // vestuario chicas
      [415, 290, 501, 344],   // vestuario chicas (bajo el baño adaptado)
      [346, 213, 413, 270],   // WC chicas
      [415, 213, 532, 290, 's'],   // baño adaptado (6 m²), abierto hacia el vestuario
      [557, 277, 752, 344],   // vestuario chicos
      [617, 227, 752, 277],   // duchas y WC chicos
      [752, 227, 816, 338],   // aseo/vestuario de personal (adaptado)
    ],
    props: [
      // Vestuario chicas
      [251, 296, 278, 342, 1.9, 0xdfe9ec, 'glass'],
      [282, 296, 309, 342, 1.9, 0xdfe9ec, 'glass'],
      [365, 215, 381, 236, 0.42, WHITE],
      [365, 212, 381, 218, 0.9, WHITE],
      [392, 215, 408, 236, 0.42, WHITE],
      [392, 212, 408, 218, 0.9, WHITE],
      [470, 218, 490, 240, 0.42, WHITE],             // baño adaptado: inodoro
      [470, 214, 490, 221, 0.9, WHITE],
      [424, 222, 446, 262, 1.9, 0xdfe9ec, 'glass'],  // ducha
      [506, 218, 524, 234, 0.9, WHITE],              // lavabo
      [330, 326, 392, 344, 0.9, SAND],
      [338, 330, 354, 342, 0.96, WHITE],
      [366, 330, 382, 342, 0.96, WHITE],
      [398, 326, 463, 344, 0.45, WOOD],
      [466, 322, 480, 344, 1.9, WALNUT],
      // Vestuario chicos
      [620, 240, 640, 276, 1.9, 0xdfe9ec, 'glass'],
      [645, 240, 665, 276, 1.9, 0xdfe9ec, 'glass'],
      [692, 236, 708, 258, 0.42, WHITE],
      [692, 232, 708, 238, 0.9, WHITE],
      [716, 236, 732, 258, 0.42, WHITE],
      [716, 232, 732, 238, 0.9, WHITE],
      [559, 300, 575, 342, 1.9, WALNUT],
      [580, 300, 690, 314, 0.45, WOOD],
      [640, 328, 752, 344, 0.9, SAND],
      [660, 331, 676, 342, 0.96, WHITE],
      [700, 331, 716, 342, 0.96, WHITE],
      [724, 331, 740, 342, 0.96, WHITE],
      // Aseo de personal
      [758, 232, 800, 262, 1.9, 0xdfe9ec, 'glass'],
      [762, 296, 782, 314, 0.42, WHITE],
      [762, 292, 782, 298, 0.9, WHITE],
      [796, 318, 812, 334, 0.9, WHITE],
    ],
    tagline: 'Comodidad después de entrenar.',
    desc: 'Dos vestuarios con duchas, taquillas, bancos y zona de lavabos con espejo retroiluminado, un baño adaptado y un aseo/vestuario adaptado para el personal. Acabados de porcelánico de gran formato.',
    services: ['Duchas y taquillas', 'Baño adaptado', 'Espejos retroiluminados'],
    cta: null,
  },
];

// Pasillos y zonas de paso (no interactivas): mismo suelo que el resto
const DECO = {
  circulation: {
    rects: [
      [501, 344, 745, 412],   // hall bajo los vestuarios, hasta el gimnasio
      [501, 277, 557, 344],   // paso entre vestuarios chicas y chicos
      [745, 340, 862, 412],   // acceso a la zona sanitaria
      [815, 128, 862, 340],   // pasillo entre Box 5 y boxes
    ],
    color: 0xd3bb94,
  },
  // Cuartos cerrados sin uso público ni rótulo (almacén del plano)
  closed: { rects: [[770, 63, 857, 128]], color: 0xd3bb94 },
};

// Fachada (alzado Cortini, Op.1 / Op.2). Segmentos en px del plano, de izquierda a derecha.
const FACADE = {
  y: 673,
  segments: [
    [237, 325, 'panel'],
    [325, 460, 'vinyl'],
    [460, 510, 'brick'],
    [510, 595, 'door'],
    [595, 645, 'window'],
    [645, 712, 'window'],
    [712, 742, 'brick'],
    [742, 968, 'logo'],
  ],
};

const SERVICES = [
  { n: '01', t: 'Fisioterapia', d: 'Desde una contractura hasta la rehabilitación de una cirugía de ligamento cruzado. Terapia manual y la última tecnología: electrólisis percutánea, INDIBA, radiofrecuencia, ecografía.', zone: 'boxes' },
  { n: '02', t: 'Unidad de la mujer', d: 'Suelo pélvico, biofeedback, preparación al parto y recuperación postparto, con profesionales especializadas.', zone: 'boxes' },
  { n: '03', t: 'Readaptación deportiva', d: 'Analizamos tu caso, tus gestos y tus mecanismos lesionales para que la vuelta al deporte sea sin sustos.', zone: 'funcional' },
  { n: '04', t: 'Pilates suelo y máquina', d: 'Reformers y trabajo en suelo, en grupos reducidos para que el monitor pueda dedicarte la atención que mereces.', zone: 'pilates' },
  { n: '05', t: 'Yoga y Barre', d: 'Fuerza, resistencia, cardio y flexibilidad. Mejora tu postura, equilibrio y coordinación.', zone: 'pilates' },
  { n: '06', t: 'Entrenamientos personales', d: 'Planificación individual ejecutada con supervisión en grupos pequeños, cada uno con sus objetivos.', zone: 'funcional' },
];

window.TG_DATA = { ZONES, DECO, FACADE, SERVICES };
})();
