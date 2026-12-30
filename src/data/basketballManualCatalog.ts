/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Mundo 1: Baloncesto — Manual para Tontos Catalog
 * Complete ES / EN Technical Movements with Step-by-Step Instructions & Fixes
 */

export interface BasketballManualMovement {
  id: string;
  category: 'ball_handling' | 'shooting' | 'finishing' | 'passing' | 'defense';
  nameES: string;
  nameEN: string;
  stepsES: string[];
  commonErrorES: string;
  fixES: string;
  neuroCueSuggestionES?: string;
}

export const BASKETBALL_MANUAL_CATALOG: BasketballManualMovement[] = [
  // ─── BOTE / BALL HANDLING ───────────────────────────────────────────────
  {
    id: 'pound_dribble',
    category: 'ball_handling',
    nameES: 'Bote de Poder',
    nameEN: 'Pound Dribble',
    stepsES: [
      'Coloca los pies al ancho de hombros con rodillas flexionadas (base baja).',
      'Empuja el balón hacia el suelo usando la yema de los dedos y el muñequeo, no la palma.',
      'El balón debe rebotar con fuerza máxima por debajo del nivel de la cadera.'
    ],
    commonErrorES: 'Golpear el balón con la palma plana o mirar fijamente el balón hacia abajo.',
    fixES: 'Mantén la mirada al frente ("ojos en el aro") y acaricia el balón con la yema.',
    neuroCueSuggestionES: '¡Bote fuerte rodilla → Cambio de ritmo!'
  },
  {
    id: 'pocket_dribble',
    category: 'ball_handling',
    nameES: 'Bote de Protección',
    nameEN: 'Pocket Dribble',
    stepsES: [
      'Gira el torso protegiendo el balón con el hombro contrario al defensor.',
      'Lleva el bote hacia el "bolsillo" trasero de tu cadera.',
      'Usa el brazo libre en ángulo de 90° (antebrazo de guardia) sin empujar.'
    ],
    commonErrorES: 'Botar frente al cuerpo permitiendo el robo directo del balón.',
    fixES: 'Sella al defensor con la cadera y lleva el bote atrás de la rodilla adelantada.'
  },
  {
    id: 'crossover',
    category: 'ball_handling',
    nameES: 'Cambio de Mano por Delante',
    nameEN: 'Front Crossover',
    stepsES: [
      'Carga el peso sobre el pie de ataque fingiendo penetración.',
      'Empuja el balón rasante por debajo de las rodillas hacia la mano opuesta.',
      'Explota con el hombro bajo atacando la cadera del defensor.'
    ],
    commonErrorES: 'Bote demasiado alto por encima de la cintura, facilitando la intercepción.',
    fixES: 'El bote debe ser bajo y seco, pasando exactamente entre tus dos rodillas.'
  },
  {
    id: 'between_the_legs',
    category: 'ball_handling',
    nameES: 'Entre Piernas',
    nameEN: 'Between the Legs Dribble',
    stepsES: [
      'Da una zancada corta hacia adelante en tijera.',
      'Pasa el balón de afuera hacia adentro entre los muslos.',
      'Recibe el balón con la otra mano con base baja y listo para cambio de dirección.'
    ],
    commonErrorES: 'Saltar hacia arriba al pasar el balón en vez de mantener el centro de gravedad bajo.',
    fixES: 'Desliza las piernas sin elevar la cabeza; tus hombros permanecen a la misma altura.'
  },
  {
    id: 'behind_the_back',
    category: 'ball_handling',
    nameES: 'Por la Espalda',
    nameEN: 'Behind the Back Dribble',
    stepsES: [
      'Flexiona rodillas y mantén el torso ligeramente inclinado al frente.',
      'Envuelve el balón por detrás de los glúteos con un golpe de muñeca curvado.',
      'Recibe con la mano contraria al lado de la cadera.'
    ],
    commonErrorES: 'Rebotar el balón contra la espalda baja o los talones.',
    fixES: 'El bote debe tocar el suelo justo detrás del talón de la pierna adelantada.'
  },
  {
    id: 'in_and_out',
    category: 'ball_handling',
    nameES: 'Adentro-Afuera',
    nameEN: 'In-and-Out Dribble',
    stepsES: [
      'Lleva el balón hacia el centro del pecho como si fueras a hacer un crossover.',
      'Gira la muñeca por encima del balón sin cargarlo (evita acompañamiento ilegal).',
      'Regresa el bote hacia el mismo lado y acelera.'
    ],
    commonErrorES: 'Poner la mano por debajo del balón (acarreo o violation de acompañamiento).',
    fixES: 'La mano siempre permanece en la parte superior y lateral del balón.'
  },
  {
    id: 'hesitation',
    category: 'ball_handling',
    nameES: 'Pausa / Hesi',
    nameEN: 'Hesitation Move (Hesi)',
    stepsES: [
      'Viniendo a velocidad, eleva ligeramente el torso y mira fijamente al aro.',
      'Haz el gesto de juntar la segunda mano sin tocar el balón (finta de tiro).',
      'Cuando el defensor se levante o congele, baja hombros y explota hacia el aro.'
    ],
    commonErrorES: 'Detener por completo los pies o tocar el balón con ambas manos.',
    fixES: 'El bote sigue vivo en suspensión flotante mientras tus ojos engañan al rival.'
  },
  {
    id: 'spin_move',
    category: 'ball_handling',
    nameES: 'Giro / Reversa',
    nameEN: 'Spin Move',
    stepsES: [
      'Planta el pie delantero como eje contra la pierna del defensor.',
      'Gira la espalda y la cadera en 180° protegiendo el balón con el cuerpo.',
      'Cambia el balón de mano durante el giro y sale hacia el aro.'
    ],
    commonErrorES: 'Girar a ciegas perdiendo el equilibrio o cometer pasos de salida.',
    fixES: 'Pega el giro al cuerpo del rival y mantén el centro de gravedad pegado al suelo.'
  },
  {
    id: 'shammgod',
    category: 'ball_handling',
    nameES: 'El Shammgod',
    nameEN: 'Shammgod Dribble',
    stepsES: [
      'Empuja el balón hacia adelante con una mano invitando al defensor a robar.',
      'Con la mano contraria, cruza rápidamente y jala el balón en diagonal hacia ti.',
      'Cambia el ritmo y rompe el espacio creado.'
    ],
    commonErrorES: 'Lanzar el balón demasiado lejos perdiendo el control.',
    fixES: 'El empuje inicial debe ser medido a 60 cm de ti; la recuperación debe ser fulgurante.'
  },

  // ─── TIRO / SHOOTING ───────────────────────────────────────────────────
  {
    id: 'one_hand_mechanics',
    category: 'shooting',
    nameES: 'Mecánica de Tiro a 1 Mano',
    nameEN: 'One-Hand Shooting Form',
    stepsES: [
      'Alinea pie, rodilla, cadera, codo y muñeca en dirección al centro del aro.',
      'Sostén el balón con la yema de la mano de tiro; debe quedar espacio de aire con la palma.',
      'Extiende el brazo en ángulo de 45°-52° y quiebra la muñeca dejando el "cuello de cisne".'
    ],
    commonErrorES: 'Abrir el codo hacia afuera en ángulo de "gallina" desviando el tiro.',
    fixES: 'El codo debe quedar debajo del balón y apuntar en línea recta al aro.'
  },
  {
    id: 'guide_hand_fix',
    category: 'shooting',
    nameES: 'Corrección de Mano Guía (Thumb Flick Fix)',
    nameEN: 'Guide Hand & Thumb Flick Correction',
    stepsES: [
      'Coloca la mano no hábil en el costado del balón únicamente como soporte.',
      'Durante la elevación y lanzamiento, la mano guía no ejerce ninguna fuerza.',
      'Al terminar el tiro, la mano guía queda inmóvil con la palma abierta hacia el balón.'
    ],
    commonErrorES: 'Empujar el balón con el pulgar de la mano izquierda (o derecha en zurdos).',
    fixES: 'Practica lanzamientos a 1 metro sujetando una moneda imaginaria entre pulgar e índice de la mano guía.'
  },
  {
    id: 'one_motion_vs_two',
    category: 'shooting',
    nameES: 'Ritmo: 1 Tiempo vs. 2 Tiempos',
    nameEN: 'One-Motion vs. Two-Motion Shot Flow',
    stepsES: [
      '1 Tiempo (One-Motion): El balón sube sincronizado con la extensión de piernas sin pausas (ideal tiradores de triple).',
      '2 Tiempos (Two-Motion): Te elevas en suspensión y lanzas en el punto más alto (ideal tiros de media distancia).'
    ],
    commonErrorES: 'Frenar el balón a la altura de la frente perdiendo toda la fuerza de las piernas.',
    fixES: 'El balón y las piernas se mueven juntos como un resorte sin interrupción.'
  }
];
