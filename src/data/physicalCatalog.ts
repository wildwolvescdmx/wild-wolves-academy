/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Mundo 2: Carga Física — 12 Benefit Categories (ES / EN + Manual para Tontos)
 * Filterable by Environment (En Casa / Calistenia / Gimnasio) & Level (0-2 Gratis / 3-8 PRO)
 */

export interface PhysicalExerciseBenefit {
  id: string;
  categoryNumber: number;
  categoryCode: string;
  categoryNameES: string;
  categoryNameEN: string;
  environment: 'home' | 'calisthenics' | 'gym' | 'court' | 'any';
  minTier: number; // 0-2 Free, 3-8 Pro
  nameES: string;
  nameEN: string;
  stepsES: string[];
  commonErrorES: string;
  fixES: string;
  equipmentRequiredES: string;
}

export const PHYSICAL_12_BENEFIT_CATALOG: PhysicalExerciseBenefit[] = [
  // 1. MOVILIDAD Y FLEXIBILIDAD
  {
    id: 'mob_ankle_dorsi',
    categoryNumber: 1,
    categoryCode: 'mobility_flexibility',
    categoryNameES: 'Movilidad y Flexibilidad',
    categoryNameEN: 'Mobility & Joint Range',
    environment: 'any',
    minTier: 0,
    nameES: 'Dorsiflexión de Tobillo contra Pared',
    nameEN: 'Wall Ankle Dorsiflexion',
    stepsES: [
      'Coloca la punta del pie a 8-10 cm de la pared.',
      'Lleva la rodilla hacia adelante hasta tocar la pared sin despegar el talón del suelo.',
      'Mantén la tensión 3 segundos y repite 12 veces por pierna.'
    ],
    commonErrorES: 'Levantar el talón del suelo para lograr tocar la pared.',
    fixES: 'Si se despega el talón, acércate 2 cm hasta lograr rango completo apoyado.',
    equipmentRequiredES: 'Pared o poste'
  },

  // 2. ACONDICIONAMIENTO FÍSICO GENERAL (PARA QUITAR LO TIESO)
  {
    id: 'gen_air_squat',
    categoryNumber: 2,
    categoryCode: 'general_conditioning',
    categoryNameES: 'Acondicionamiento General (Quitar lo Tieso)',
    categoryNameEN: 'General Conditioning',
    environment: 'any',
    minTier: 0,
    nameES: 'Sentadilla de Peso Corporal Profunda',
    nameEN: 'Deep Bodyweight Squat',
    stepsES: [
      'Pies separados al ancho de hombros con puntas ligeramente hacia afuera.',
      'Baja las caderas hacia atrás y abajo manteniendo el pecho erguido.',
      'Llega al menos a 90° de flexión y empuja fuerte con toda la planta del pie para subir.'
    ],
    commonErrorES: 'Colapsar las rodillas hacia adentro o despegar los talones.',
    fixES: 'Imagina que empujas el suelo hacia afuera con los pies durante todo el recorrido.',
    equipmentRequiredES: 'Ninguno (Peso corporal)'
  },
  {
    id: 'gen_pushups',
    categoryNumber: 2,
    categoryCode: 'general_conditioning',
    categoryNameES: 'Acondicionamiento General (Quitar lo Tieso)',
    categoryNameEN: 'General Conditioning',
    environment: 'any',
    minTier: 0,
    nameES: 'Lagartija / Flexión de Pecho Estricta',
    nameEN: 'Strict Floor Push-Up',
    stepsES: [
      'Manos en el suelo debajo de los hombros, cuerpo en plancha recta.',
      'Baja el pecho a 3 cm del suelo manteniendo los codos a 45° del torso.',
      'Empuja el suelo con fuerza hasta extender completamente los brazos.'
    ],
    commonErrorES: 'Dejar caer la cadera hacia abajo (arqueo lumbar) o abrir los codos a 90°.',
    fixES: 'Aprieta glúteos y abdomen firmes durante cada repetición.',
    equipmentRequiredES: 'Piso firme'
  },

  // 3. FRENADO Y ATERRIZAJE (DECELERATION & LANDING)
  {
    id: 'land_drop_freeze',
    categoryNumber: 3,
    categoryCode: 'landing_deceleration',
    categoryNameES: 'Frenado y Aterrizaje Seguro',
    categoryNameEN: 'Deceleration & Landing Mechanics',
    environment: 'any',
    minTier: 0,
    nameES: 'Caída de Puntillas a Posición de Poder (Drop Freeze)',
    nameEN: 'Snap Down / Drop Freeze',
    stepsES: [
      'Inicia de puntillas con los brazos arriba en máxima extensión.',
      'Déjate caer de golpe a una base ancha atlética, llevando caderas atrás y brazos a los costados.',
      'Congela la posición 2 segundos sin tambalearte ni hacer ruido al aterrizar.'
    ],
    commonErrorES: 'Aterrizar con las piernas rectas o hacer un impacto seco y sonoro.',
    fixES: 'Aterriza suave como un felino absorbiendo el impacto con tobillos, rodillas y cadera.',
    equipmentRequiredES: 'Ninguno'
  },

  // 4. ESTABILIDAD Y TOBILLOS (BALANCE & ANKLES)
  {
    id: 'bal_single_leg_clock',
    categoryNumber: 4,
    categoryCode: 'balance_ankles',
    categoryNameES: 'Estabilidad y Tobillos Fuertes',
    categoryNameEN: 'Balance & Ankle Durability',
    environment: 'any',
    minTier: 0,
    nameES: 'Reloj en 1 Pie (Single Leg Balance)',
    nameEN: 'Single Leg Balance & Reach',
    stepsES: [
      'Párate sobre tu pie hábil con la rodilla desbloqueada (microflexión).',
      'Con el pie flotante toca suavemente 12, 3, 6 y 9 del reloj imaginario.',
      'Mantén el arco del pie activo sin dejar que el tobillo se venza hacia adentro.'
    ],
    commonErrorES: 'Bloquear la rodilla completamente recta o dejar caer el arco del pie.',
    fixES: 'Agarra el suelo con los 5 dedos del pie como si fueran garras.',
    equipmentRequiredES: 'Suelo'
  },

  // 5. VELOCIDAD Y PRIMER PASO (LINEAR SPEED)
  {
    id: 'spd_wall_march',
    categoryNumber: 5,
    categoryCode: 'speed_first_step',
    categoryNameES: 'Velocidad y Primer Paso',
    categoryNameEN: 'Linear Speed & Acceleration',
    environment: 'any',
    minTier: 1,
    nameES: 'Marcha de Aceleración contra Pared a 45°',
    nameEN: 'Wall Drill 45-Degree March',
    stepsES: [
      'Apoya las manos en la pared con el cuerpo inclinado en línea recta a 45°.',
      'Sube una rodilla flexionada a 90° con la punta del pie mirando hacia arriba (dorsiflexión).',
      'Alterna piernas con un golpe rápido y explosivo contra el suelo.'
    ],
    commonErrorES: 'Flexionar la cadera quebrando la línea recta del cuerpo.',
    fixES: 'Mantén una línea recta inquebrantable desde el talón de apoyo hasta la coronilla.',
    equipmentRequiredES: 'Pared'
  },

  // 6. AGILIDAD Y CAMBIO DE DIRECCIÓN
  {
    id: 'agi_pro_agility_5_10_5',
    categoryNumber: 6,
    categoryCode: 'agility_cod',
    categoryNameES: 'Agilidad y Cambio de Dirección',
    categoryNameEN: 'Agility & Change of Direction',
    environment: 'court',
    minTier: 1,
    nameES: 'Drill Pro Agility 5-10-5',
    nameEN: '5-10-5 Pro Agility Shuttle',
    stepsES: [
      'Inicia en posición atlética en el cono central.',
      'Explota 5 metros a la derecha, toca la línea con la mano y gira.',
      'Acelera 10 metros al lado opuesto, toca línea y remata 5 metros al centro.'
    ],
    commonErrorES: 'Erguir el torso al momento de frenar provocando resbalones.',
    fixES: 'Baja el centro de gravedad 2 pasos antes de llegar a la línea para frenar con control.',
    equipmentRequiredES: '3 conos o marcas en suelo'
  },

  // 7. EXPLOSIVIDAD Y PLIOMETRÍA
  {
    id: 'plyo_pogo_jumps',
    categoryNumber: 7,
    categoryCode: 'explosiveness_plyo',
    categoryNameES: 'Explosividad y Pliometría',
    categoryNameEN: 'Explosiveness & Plyometrics',
    environment: 'any',
    minTier: 1,
    nameES: 'Saltos Pogo de Tobillo (Reactividad de Tendón)',
    nameEN: 'Ankle Pogo Hops',
    stepsES: [
      'Párate erguido y salta usando casi exclusivamente el rebote de tus tobillos.',
      'Mantén las rodillas casi rectas y el contacto con el suelo por debajo de 0.2 segundos.',
      'Rebota 15 veces seguidas buscando altura y mínimo tiempo en el suelo.'
    ],
    commonErrorES: 'Flexionar las rodillas en exceso convirtiendo el salto en sentadilla.',
    fixES: 'Tus tobillos son resortes de acero; apenas toques el suelo, sal disparado hacia arriba.',
    equipmentRequiredES: 'Suelo con tracción'
  },

  // 8. SALTO VERTICAL 1 Y 2 PIES (BOSCO ENGINE)
  {
    id: 'vjump_max_approach',
    categoryNumber: 8,
    categoryCode: 'vertical_jump',
    categoryNameES: 'Salto Vertical 1 y 2 Pies (Bosco IA)',
    categoryNameEN: 'Vertical Jump — Bilateral & Unilateral',
    environment: 'court',
    minTier: 1,
    nameES: 'Salto Máximo a 2 Pies con Carrera de 2 Pasos',
    nameEN: 'Max Two-Foot Approach Jump',
    stepsES: [
      'Da 2 pasos de aproximación ganando velocidad horizontal.',
      'Planta el penúltimo paso largo y el último paso corto de bloqueo (plant foot).',
      'Balancea ambos brazos con violencia hacia arriba y transfiere la inercia a salto vertical.'
    ],
    commonErrorES: 'No usar los brazos o frenar antes de despegar.',
    fixES: 'El braceo sincronizado añade entre 5 y 10 cm reales a tu elevación.',
    equipmentRequiredES: 'Aro o tablero para medir'
  },

  // 9. SALTO DE LONGITUD
  {
    id: 'broad_jump_standing',
    categoryNumber: 9,
    categoryCode: 'broad_jump',
    categoryNameES: 'Salto de Longitud Horizontal',
    categoryNameEN: 'Broad Jump & Horizontal Bounds',
    environment: 'any',
    minTier: 1,
    nameES: 'Salto Horizontal desde Parado (Broad Jump)',
    nameEN: 'Standing Broad Jump',
    stepsES: [
      'Pies al ancho de hombros detrás de la línea.',
      'Balancea brazos atrás, flexiona caderas y explota hacia adelante en ángulo de 45°.',
      'Aterriza con ambos pies a la vez y clava la postura sin dar pasos adelante.'
    ],
    commonErrorES: 'Lanzarse hacia arriba en vez de hacia adelante perdiendo distancia.',
    fixES: 'Empuja el piso hacia atrás para propulsar tu cuerpo al frente.'
    ,equipmentRequiredES: 'Cinta métrica o marcas en piso'
  },

  // 10. RESISTENCIA DE BASQUETBOL
  {
    id: 'endurance_line_suicide',
    categoryNumber: 10,
    categoryCode: 'basketball_endurance',
    categoryNameES: 'Resistencia Específica de Básquetbol',
    categoryNameEN: 'Game Conditioning & Repeat Sprints',
    environment: 'court',
    minTier: 1,
    nameES: 'Suicidios Tradicionales de Cancha (Line Sprints)',
    nameEN: 'Full Court Suicide Sprints',
    stepsES: [
      'Línea de fondo → Tiro libre → Regreso.',
      'Línea de fondo → Medio campo → Regreso.',
      'Línea de fondo → Tiro libre opuesto → Regreso.',
      'Línea de fondo → Cancha completa → Regreso en menos de 28 segundos.'
    ],
    commonErrorES: 'No agacharse a tocar la línea en los giros.',
    fixES: 'Toca la línea con los dedos flexionando la cadera, no solo doblando la espalda.',
    equipmentRequiredES: 'Cancha de baloncesto completa'
  },

  // 11. FUERZA Y MÚSCULO — CALISTENIA VS GIMNASIO
  {
    id: 'str_chin_ups_calisthenics',
    categoryNumber: 11,
    categoryCode: 'strength_muscle',
    categoryNameES: 'Fuerza y Músculo (Calistenia vs Gimnasio)',
    categoryNameEN: 'Calisthenics & Gym Strength',
    environment: 'calisthenics',
    minTier: 2,
    nameES: 'Dominada Supina Estricta (Chin-Up)',
    nameEN: 'Strict Chin-Up',
    stepsES: [
      'Cuélgate de la barra con agarre mirando hacia ti al ancho de hombros.',
      'Inicia el tirón bajando las escápulas antes de flexionar los brazos.',
      'Lleva la barbilla claramente por encima de la barra y baja con control en 2 segundos.'
    ],
    commonErrorES: 'Patear con las piernas (kipping) para impulsarse.',
    fixES: 'Cruza los tobillos y mantén el abdomen rígido; solo tus dorsales y bíceps trabajan.',
    equipmentRequiredES: 'Barra de dominadas'
  },

  // 12. CORE Y ANTI-ROTACIÓN
  {
    id: 'core_pallof_press',
    categoryNumber: 12,
    categoryCode: 'core_anti_rotation',
    categoryNameES: 'Core y Anti-Rotación',
    categoryNameEN: 'Core & Anti-Rotation Stability',
    environment: 'any',
    minTier: 1,
    nameES: 'Press Pallof con Banda (Blindaje del Tronco)',
    nameEN: 'Pallof Press Anti-Rotation',
    stepsES: [
      'Ancla una banda a la altura del pecho y aléjate de lado para crear tensión.',
      'Sostén la banda al centro del pecho con base atlética firme.',
      'Extiende los brazos al frente sin permitir que la banda rote tu torso ni un solo centímetro.'
    ],
    commonErrorES: 'Permitir que los hombros o caderas giren hacia el punto de anclaje.',
    fixES: 'Bloquea el ombligo y glúteos; tu cuerpo debe ser un bloque de concreto inmóvil.',
    equipmentRequiredES: 'Banda elástica o polea'
  }
];
