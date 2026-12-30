// ============================================================
// Wild Wolves CDMX — Physical Engine & Athlete Progression
// Operational Manual: docs/reference-books/manual_preparacion_fisica.md
// Headquarters: Deportivo Carmen Serdán, CDMX
// ============================================================

import {
  AthleteDNA,
  AthleteDNAAgeGroup,
  AthleteDNAGender,
  PhysicalTierLevel,
  DailyReadinessCheckin,
  ReadinessEvaluationResult,
  WorkoutBlock,
  WorkoutExercise,
  PhysicalTierDefinition,
  VerticalJumpTest,
  Protocol55Shots
} from '../types/wildwolves';

// ─── Special Guardrail Routine: Femenil ACL Prevention ───────
/**
 * Mandatory warm-up block for Femenil athletes before high-impact or court work.
 * Targets gluteus medius activation, knee valgus collapse prevention, and landing mechanics.
 */
export const FEMENIL_ACL_PREVENTION_WARMUP: WorkoutBlock = {
  id: 'block-acl-prevention-femenil',
  name: 'Protocolo de Activación Neuromuscular y Prevención LCA (Femenil)',
  focus: 'prevencion_lesiones',
  description:
    'Calentamiento cinemático obligatorio diseñado para estabilizar la cadera y rodillas, erradicando el colapso en valgo durante desaceleraciones y saltos.',
  targetRepsOrDuration: '10-12 minutos continuos',
  restBetweenSetsSec: 30,
  intensity: 'moderada',
  exercises: [
    {
      name: 'Monstruo con banda en tobillos (Lateral Monster Walks)',
      sets: 3,
      reps: 15,
      equipment: 'banda_polea_2kg',
      coachingCue:
        'Pies paralelos a la anchura de hombros. Mantén tensión constante en la banda y evita que las rodillas colapsen hacia adentro.',
      isPlyometric: false
    },
    {
      name: 'Almejas en suelo (Clamshells) con banda en rodillas',
      sets: 3,
      reps: 15,
      equipment: 'banda_polea_2kg',
      coachingCue:
        'Activa el glúteo medio en la parte alta. Pausa de 1 segundo arriba sin rotar la columna lumbar.',
      isPlyometric: false
    },
    {
      name: 'Puente de glúteo unipodal con pausa isométrica',
      sets: 3,
      reps: 10,
      equipment: 'peso_corporal',
      coachingCue:
        'Empuja fuerte con el talón. La pelvis debe mantenerse nivelada como una mesa.',
      isPlyometric: false
    },
    {
      name: 'Aterrizaje bipodal controlado (Drop Freeze) punta-planta-talón',
      sets: 3,
      reps: 8,
      equipment: 'peso_corporal',
      coachingCue:
        'Cae como un ninja en silencio absoluto. Amortigua en flexión de 60°-90° con rodillas alineadas al segundo dedo del pie.',
      isPlyometric: true
    }
  ]
};

// ─── Official 9-Tier Physical Definitions ────────────────────
export const PHYSICAL_TIERS: Record<PhysicalTierLevel, PhysicalTierDefinition> = {
  nivel_0: {
    tier: 'nivel_0',
    name: 'Nivel 0: Acondicionamiento Inicial y Adaptación Anatómica',
    durationWeeks: 4,
    targetWeeklyGames: 1,
    progressionMilestones: [
      'Sentadilla isométrica en pared (Wall-Sit) a 90° sostenida durante 30 segundos sin vibración muscular.',
      'Completar 100 saltos básicos de cuerda continuos a ritmo constante sin tropiezo.',
      'Plancha abdominal frontal controlada durante 35 segundos con pelvis neutra.',
      'Alineación correcta rodilla-tobillo en 12 desplantes caminando sin pérdida de balance.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 100,
      shuttleRunTargetSec: 32,
      description:
        'Acondicionamiento aeróbico de baja intensidad. Desarrollo de capilarización periférica y ritmo constante con cuerda.'
    },
    multiModalRoutines: [
      {
        id: 'n0-block-legs-iso',
        name: 'Isometría y Tren Inferior Inicial',
        focus: 'fuerza_isometria',
        description: 'Construcción de base tendinosa en tendón rotuliano y cuádriceps sin impacto articular nocivo.',
        targetRepsOrDuration: '3 series x 30s',
        restBetweenSetsSec: 60,
        intensity: 'baja',
        exercises: [
          {
            name: 'Sentadillas estáticas en pared (Wall-Sits)',
            sets: 3,
            durationSec: 30,
            equipment: 'peso_corporal',
            coachingCue: 'Espalda completamente pegada al muro, muslos paralelos al piso, respiración profunda.',
            isPlyometric: false
          },
          {
            name: 'Desplantes caminando (Walking Lunges) con autocarga',
            sets: 3,
            reps: 10,
            equipment: 'peso_corporal',
            coachingCue: 'Paso largo, torso erguido. La rodilla delantera nunca sobrepasa la punta del pie.',
            isPlyometric: false
          },
          {
            name: 'Elevaciones de pantorrilla bipodal en suelo',
            sets: 3,
            reps: 15,
            equipment: 'peso_corporal',
            coachingCue: 'Subida en 1 segundo explosivo, descenso lento en 3 segundos sintiendo el sóleo.',
            isPlyometric: false
          }
        ]
      },
      {
        id: 'n0-block-core-base',
        name: 'Core y Estabilidad Lumbar Inicial',
        focus: 'core_estabilidad',
        description: 'Fijación de la faja abdominal para proteger la espalda baja durante la carrera en duela exterior.',
        targetRepsOrDuration: '3 series x 30s',
        restBetweenSetsSec: 45,
        intensity: 'baja',
        exercises: [
          {
            name: 'Plancha abdominal frontal en antebrazos',
            sets: 3,
            durationSec: 35,
            equipment: 'peso_corporal',
            coachingCue: 'Aprieta glúteos y empuja el suelo con los codos para separar omóplatos.',
            isPlyometric: false
          },
          {
            name: 'Dead bugs coordinados (patrón cruzado)',
            sets: 3,
            reps: 10,
            equipment: 'peso_corporal',
            coachingCue: 'Baja brazo derecho y pierna izquierda simultáneos manteniendo la zona lumbar pegada al suelo.',
            isPlyometric: false
          }
        ]
      }
    ]
  },

  iniciacion: {
    tier: 'iniciacion',
    name: 'Nivel Iniciación: Fundamentos, Coordinación y Tono',
    durationWeeks: 6,
    targetWeeklyGames: 1,
    progressionMilestones: [
      'Wall-Sit sostenido por 45 segundos manteniendo 90° con respiración diafragmática fluida.',
      '150 saltos de cuerda seguidos a cadencia ágil (120 saltos/minuto).',
      'Desplantes caminando en 2 series de 14 pasos con control excéntrico y postura erguida.',
      'Flexiones estrictas en suelo (inclinadas o sobre rodillas) de 10 repeticiones.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 150,
      shuttleRunTargetSec: 28,
      description:
        'Resistencia cardiovascular inicial con transferencias a los cambios de posesión y transiciones rápidas.'
    },
    multiModalRoutines: [
      {
        id: 'ini-block-lower-eccentric',
        name: 'Fuerza Excéntrica y Estabilidad Unilateral',
        focus: 'fuerza_isometria',
        description: 'Fortalecimiento de tobillos y rodillas con énfasis en absorción de frenadas.',
        targetRepsOrDuration: '3 series x 12 reps',
        restBetweenSetsSec: 60,
        intensity: 'moderada',
        exercises: [
          {
            name: 'Sentadillas estáticas en pared (Wall-Sits)',
            sets: 3,
            durationSec: 45,
            equipment: 'peso_corporal',
            coachingCue: 'Sostén a 90° exactos. No apoyes las manos sobre los muslos.',
            isPlyometric: false
          },
          {
            name: 'Elevaciones de pantorrilla a una pierna (Single-Leg Calf Raises)',
            sets: 3,
            reps: 12,
            equipment: 'peso_corporal',
            coachingCue: 'Sube al punto máximo del metatarso, pausa de 1 segundo arriba.',
            isPlyometric: false
          },
          {
            name: 'Desplantes caminando continuos',
            sets: 3,
            reps: 12,
            equipment: 'peso_corporal',
            coachingCue: 'Enfócate en la rodilla trasera bajando casi a tocar el suelo con suavidad.',
            isPlyometric: false
          }
        ]
      },
      {
        id: 'ini-block-upper-light',
        name: 'Tren Superior Ligero y Postura de Tiro',
        focus: 'tren_superior_ligero',
        description: 'Introducción de mancuernas de 2kg y bandas de resistencia ligera para eltoides y tríceps.',
        targetRepsOrDuration: '3 series x 12-15 reps',
        restBetweenSetsSec: 45,
        intensity: 'moderada',
        exercises: [
          {
            name: 'Press militar ligero con mancuernas de 2 kg',
            sets: 3,
            reps: 12,
            equipment: 'mancuernas_2kg',
            coachingCue: 'Empuje vertical recto, bloquea arriba con control escapular.',
            isPlyometric: false
          },
          {
            name: 'Extensiones de tríceps con mancuerna de 2 kg / banda',
            sets: 3,
            reps: 15,
            equipment: 'mancuernas_2kg',
            coachingCue: 'Codos cerrados apuntando al frente, extensión completa simulando el quiebre de tiro.',
            isPlyometric: false
          }
        ]
      }
    ]
  },

  basico: {
    tier: 'basico',
    name: 'Nivel Básico: Mecánica de Movimiento y Frenado Dinámico',
    durationWeeks: 8,
    targetWeeklyGames: 2,
    progressionMilestones: [
      'Wall-Sit a 90° durante 60 segundos completos sin temblor muscular visible.',
      '250 saltos de cuerda continuos sin tropiezo a cadencia alta.',
      'Aterrizaje unipodal reactivo manteniendo equilibrio 3 segundos sin apoyo secundario.',
      'Shuttle run de 4 líneas (suicidio básico) completado en menos de 25 segundos.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 250,
      shuttleRunTargetSec: 25,
      description:
        'Resistencia a intervalos de media intensidad. Eficiencia en la desaceleración y cambio de dirección brusco.'
    },
    guardrails: {
      maxAgeGroup: '10-12',
      bodyweightOnly: true,
      movementMasteryFocus: true
    },
    multiModalRoutines: [
      {
        id: 'bas-block-plyo-intro',
        name: 'Introducción a Pliometría y Desaceleración',
        focus: 'pliometria_salto',
        description: 'Mecánica de despegue y recepción suave punta-planta-talón.',
        targetRepsOrDuration: '4 series x 8 saltos',
        restBetweenSetsSec: 60,
        intensity: 'moderada',
        exercises: [
          {
            name: 'Saltos verticales controlados con frenado suave',
            sets: 3,
            reps: 8,
            equipment: 'peso_corporal',
            coachingCue: 'Salto explosivo arriba, recepción con flexión elástica y caderas hacia atrás.',
            isPlyometric: true
          },
          {
            name: 'Wall-Sits sostenidos a 90°',
            sets: 3,
            durationSec: 60,
            equipment: 'peso_corporal',
            coachingCue: 'Resistencia isométrica profunda. Fuerza en cuádriceps.',
            isPlyometric: false
          },
          {
            name: 'Saltos laterales sobre línea de cancha con pausa en un pie',
            sets: 3,
            reps: 10,
            equipment: 'peso_corporal',
            coachingCue: 'Estabiliza el tobillo en cada apoyo lateral.',
            isPlyometric: true
          }
        ]
      },
      {
        id: 'bas-block-core-dynamic',
        name: 'Core Antirrotacional y Resistencia',
        focus: 'core_estabilidad',
        description: 'Desarrollo de fuerza del transverso para aguantar contactos legales en penetración.',
        targetRepsOrDuration: '3 series x 45s',
        restBetweenSetsSec: 45,
        intensity: 'moderada',
        exercises: [
          {
            name: 'Plancha abdominal frontal y laterales alternadas',
            sets: 3,
            durationSec: 45,
            equipment: 'peso_corporal',
            coachingCue: 'Cuerpo como una tabla rígida, sin dejar caer la cadera.',
            isPlyometric: false
          },
          {
            name: 'Elevaciones de piernas controladas en suelo',
            sets: 3,
            reps: 12,
            equipment: 'peso_corporal',
            coachingCue: 'Baja las piernas lentamente sin despegar la zona lumbar del piso.',
            isPlyometric: false
          }
        ]
      }
    ]
  },

  intermedio: {
    tier: 'intermedio',
    name: 'Nivel Intermedio: Fuerza Funcional, Agilidad y Potencia',
    durationWeeks: 10,
    targetWeeklyGames: 2,
    progressionMilestones: [
      'Wall-Sit a 60° (tensión excéntrica alta) durante 45 segundos continuos.',
      '400 saltos de cuerda continuos o 25 saltos dobles (double-unders).',
      'Ganancia comprobada de +5 cm en salto vertical en test combine.',
      'Desplantes explosivos con salto alternado (Split Jumps) 3 series de 10 repeticiones.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 400,
      shuttleRunTargetSec: 23,
      description:
        'Potencia aeróbica y resistencia a la fatiga durante transiciones ofensivas y defensivas a campo completo.'
    },
    multiModalRoutines: [
      {
        id: 'int-block-explosive-legs',
        name: 'Pliometría Reactiva y Fuerza Unilateral',
        focus: 'pliometria_salto',
        description: 'Potenciación del ciclo estiramiento-acortamiento (CEA) para primer paso explosivo.',
        targetRepsOrDuration: '4 series x 10 reps',
        restBetweenSetsSec: 75,
        intensity: 'alta',
        exercises: [
          {
            name: 'Split jumps explosivos con cambio en el aire',
            sets: 3,
            reps: 10,
            equipment: 'peso_corporal',
            coachingCue: 'Despega con máxima altura y cambia los pies velozmente en el aire.',
            isPlyometric: true
          },
          {
            name: 'Sentadillas en pared a 60° con elevación alterna de talones',
            sets: 3,
            durationSec: 45,
            equipment: 'peso_corporal',
            coachingCue: 'Mayor activación de cuádriceps y gemelos bajo tensión continua.',
            isPlyometric: false
          },
          {
            name: 'Single-leg calf raises con mancuernas de 2 kg',
            sets: 3,
            reps: 15,
            equipment: 'mancuernas_2kg',
            coachingCue: 'Sujeta las mancuernas a los lados y mantén el equilibrio.',
            isPlyometric: false
          }
        ]
      },
      {
        id: 'int-block-upper-resistance',
        name: 'Tren Superior con Sobrecarga Funcional (2 kg)',
        focus: 'tren_superior_ligero',
        description: 'Fuerza funcional de hombros, bíceps y tríceps para tiros lejanos y defensa activa.',
        targetRepsOrDuration: '3 series x 15 reps',
        restBetweenSetsSec: 45,
        intensity: 'moderada',
        exercises: [
          {
            name: 'Press militar y elevaciones laterales con mancuernas 2 kg',
            sets: 3,
            reps: 15,
            equipment: 'mancuernas_2kg',
            coachingCue: 'Movimiento fluido y controlado sin balanceo del tronco.',
            isPlyometric: false
          },
          {
            name: 'Curl de bíceps con banda/polea de 2 kg y tensión continua',
            sets: 3,
            reps: 15,
            equipment: 'banda_polea_2kg',
            coachingCue: 'Mantén la banda tensa durante todo el recorrido para control de agarre del balón.',
            isPlyometric: false
          }
        ]
      }
    ]
  },

  avanzado: {
    tier: 'avanzado',
    name: 'Nivel Avanzado: Explosividad Máxima y Salto Vertical',
    durationWeeks: 12,
    targetWeeklyGames: 3,
    progressionMilestones: [
      'Salto vertical reactivo superando 55 cm en varonil o 45 cm en femenil.',
      '50 saltos dobles de cuerda (double-unders) sin interrupción.',
      'Shuttle run suicidio FIBA completado en menos de 21 segundos.',
      'Wall-Sit con mancuernas de 2 kg sobre los muslos sostenido por 50 segundos a 90°.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 500,
      shuttleRunTargetSec: 21,
      description:
        'Potencia anaeróbica láctica y velocidad de recuperación en descansos breves de partido.'
    },
    multiModalRoutines: [
      {
        id: 'avz-block-depth-jumps',
        name: 'Pliometría de Choque y Salto Vertical Puro',
        focus: 'pliometria_salto',
        description: 'Caídas desde altura (Depth drops) con tiempo de contacto mínimo en suelo.',
        targetRepsOrDuration: '4 series x 6-8 reps',
        restBetweenSetsSec: 90,
        intensity: 'alta',
        exercises: [
          {
            name: 'Depth drops con rebote vertical explosivo hacia aro',
            sets: 4,
            reps: 6,
            equipment: 'peso_corporal',
            coachingCue: 'Toca el suelo como si quemara; rebote instantáneo hacia la red.',
            isPlyometric: true
          },
          {
            name: 'Wall-Sit a 90° con mancuernas de 2 kg en muslos',
            sets: 3,
            durationSec: 50,
            equipment: 'mancuernas_2kg',
            coachingCue: 'Mantén los brazos relajados a los lados y la espalda pegada a la pared.',
            isPlyometric: false
          },
          {
            name: 'Desplantes caminando con salto final al aro',
            sets: 3,
            reps: 12,
            equipment: 'peso_corporal',
            coachingCue: 'Paso explosivo y despegue a 1 pierna buscando tocar tablero.',
            isPlyometric: true
          }
        ]
      },
      {
        id: 'avz-block-rotational-core',
        name: 'Core Rotacional y Resistencia Isométrica Extrema',
        focus: 'core_estabilidad',
        description: 'Potencia de cadera y transferencia de fuerza del suelo a la mano de tiro.',
        targetRepsOrDuration: '4 series x 20 reps',
        restBetweenSetsSec: 60,
        intensity: 'alta',
        exercises: [
          {
            name: 'Giros rusos (Russian Twists) con mancuerna de 2 kg',
            sets: 4,
            reps: 20,
            equipment: 'mancuernas_2kg',
            coachingCue: 'Gira con los hombros y tórax manteniendo los talones despegados.',
            isPlyometric: false
          },
          {
            name: 'Plancha en barra con rodillas al pecho (Hanging knee raises)',
            sets: 3,
            reps: 12,
            equipment: 'peso_corporal',
            coachingCue: 'Sin balanceo inercial; eleva rodillas apretando la zona baja del abdomen.',
            isPlyometric: false
          }
        ]
      }
    ]
  },

  experto: {
    tier: 'experto',
    name: 'Nivel Experto: Acondicionamiento Competitivo y Tiro en Fatiga',
    durationWeeks: 14,
    targetWeeklyGames: 3,
    progressionMilestones: [
      'Salto vertical > 65 cm en varonil o > 52 cm en femenil.',
      'Wall-Sit sostenido por 90 segundos continuos a 90°.',
      'Test de 55 Tiros: efectividad superior al 65% ejecutado inmediatamente después de 300 saltos de cuerda.',
      'Suicidio FIBA en menos de 20 segundos.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 600,
      shuttleRunTargetSec: 20,
      description:
        'Resistencia de competición para minutos finales en duela exterior bajo el calor y altura de CDMX.'
    },
    multiModalRoutines: [
      {
        id: 'exp-block-fatigue-shooting',
        name: 'Circuito de Agilidad y Tiro bajo Fatiga Láctica',
        focus: 'resistencia_aerobica',
        description: 'Simulación de últimos 3 minutos de juego cerrado con ritmo cardíaco elevado.',
        targetRepsOrDuration: '4 rondas de 4 minutos',
        restBetweenSetsSec: 60,
        intensity: 'alta',
        exercises: [
          {
            name: 'Sprint de 15m con frenada en un tiempo y salto de suspensión',
            sets: 4,
            reps: 8,
            equipment: 'peso_corporal',
            coachingCue: 'Cuadra los pies hacia el aro a pesar de la aceleración.',
            isPlyometric: true
          },
          {
            name: 'Wall-Sit sostenido con abducción de banda elástica',
            sets: 3,
            durationSec: 60,
            equipment: 'banda_polea_2kg',
            coachingCue: 'Empuja hacia afuera contra la banda manteniendo los 90°.',
            isPlyometric: false
          },
          {
            name: 'Saltos de cuerda dobles seguidos de 5 tiros libres',
            sets: 3,
            reps: 30,
            equipment: 'cuerda',
            coachingCue: 'Regula la frecuencia cardíaca en la línea de libres antes de lanzar.',
            isPlyometric: true
          }
        ]
      }
    ]
  },

  militar: {
    tier: 'militar',
    name: 'Nivel Militar: Resistencia Táctica, Dureza Mental y Carga Continua',
    durationWeeks: 16,
    targetWeeklyGames: 4,
    progressionMilestones: [
      'Completar circuito de combate táctico de 4 estaciones sin pausas intermedias.',
      '800 saltos de cuerda con aceleraciones a máxima velocidad cada 100 saltos.',
      'Resistencia al ácido láctico en duela exterior con cero pérdida de postura defensiva.',
      'Flexiones estrictas en suelo 40 repeticiones continuas con ritmo estricto.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 800,
      shuttleRunTargetSec: 19,
      description:
        'Capacidad anaeróbica y tenacidad psicológica inspirada en protocolos de entrenamiento militar.'
    },
    multiModalRoutines: [
      {
        id: 'mil-block-tactical-endurance',
        name: 'Sobrecarga Táctica y Resistencia Total',
        focus: 'resistencia_aerobica',
        description: 'Estaciones de alta intensidad que combinan fuerza de choque, burpees y desplazamientos defensivos.',
        targetRepsOrDuration: '5 rondas sin parar',
        restBetweenSetsSec: 45,
        intensity: 'maxima',
        exercises: [
          {
            name: 'Burpees tácticos con salto vertical tocando red o tablero',
            sets: 4,
            reps: 15,
            equipment: 'peso_corporal',
            coachingCue: 'Pecho al piso, despegue elástico inmediato buscando máxima altura.',
            isPlyometric: true
          },
          {
            name: 'Desplazamientos defensivos con mancuernas de 2 kg en brazos extendidos',
            sets: 4,
            durationSec: 45,
            equipment: 'mancuernas_2kg',
            coachingCue: 'Brazos a la altura de los ojos simulando punteo de tiro.',
            isPlyometric: false
          },
          {
            name: 'Plancha frontal militar de 90 segundos con arrastre en antebrazos',
            sets: 3,
            durationSec: 90,
            equipment: 'peso_corporal',
            coachingCue: 'Mantén la mandíbula relajada y el core blindado.',
            isPlyometric: false
          }
        ]
      }
    ]
  },

  elite_pro: {
    tier: 'elite_pro',
    name: 'Nivel Élite Pro: Rendimiento NCAA / Nacional Profesional',
    durationWeeks: 20,
    targetWeeklyGames: 4,
    progressionMilestones: [
      'Salto vertical > 75 cm en varonil o > 60 cm en femenil en combine estricto.',
      'Capacidad comprobada de disputar doble jornada de torneo de fin de semana sin decaimiento técnico.',
      'Aceleración de 0 a 100 km/h en 3 pasos con frenado reactivo sin estrés patelar.',
      '1,000 saltos de cuerda continuos con variantes cruzadas y dobles.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 1000,
      shuttleRunTargetSec: 18,
      description:
        'Pico atlético de élite adaptado al ritmo de juego semiprofesional y torneos nacionales federados.'
    },
    multiModalRoutines: [
      {
        id: 'pro-block-complex-contrast',
        name: 'Entrenamiento por Contraste Complejo (PAP)',
        focus: 'pliometria_salto',
        description: 'Isometría máxima seguida de liberación explosiva balística para reclutamiento de unidades motoras rápidas.',
        targetRepsOrDuration: '5 series x 4 contrastes',
        restBetweenSetsSec: 90,
        intensity: 'maxima',
        exercises: [
          {
            name: 'Contraste: Wall-Sit a 60° (30s) + 5 saltos verticales con rebote inmediato',
            sets: 4,
            reps: 5,
            equipment: 'peso_corporal',
            coachingCue: 'Aprovecha la potenciación post-activación para volar hacia el aro.',
            isPlyometric: true
          },
          {
            name: 'Prensa militar unilateral con mancuerna 2 kg + banda de resistencia',
            sets: 3,
            reps: 12,
            equipment: 'banda_polea_2kg',
            coachingCue: 'Transferencia directa a tiros de 8.5 metros tras bote.',
            isPlyometric: false
          }
        ]
      }
    ]
  },

  ultra_instinto: {
    tier: 'ultra_instinto',
    name: 'Nivel Ultra Instinto: Maestría Atlética Autónoma y Flujo Puro',
    durationWeeks: 24,
    targetWeeklyGames: 5,
    progressionMilestones: [
      'Autorregulación biomecánica instintiva: cero degradación del tiro tras 6 horas semanales de carga.',
      'Tiempo de reacción neuromuscular en duela menor a 180 ms.',
      'Adherencia del 100% a los protocolos de recuperación activa, sueño y nutrición deportiva.',
      'Efectividad global > 75% en Protocolo de 55 Tiros en condiciones de estrés.'
    ],
    aerobicEngine: {
      jumpRopeTargetReps: 1200,
      shuttleRunTargetSec: 17,
      description:
        'Economía biomecánica absoluta. El cuerpo responde con velocidad refleja sin esfuerzo aparente ni tensión residual.'
    },
    multiModalRoutines: [
      {
        id: 'ult-block-instinctive-flow',
        name: 'Flujo Cinético Integrado y Recuperación Obligatoria',
        focus: 'fuerza_isometria',
        description: 'Sesión integral que une picos de máxima velocidad con bloques mandatorios de regeneración articular.',
        targetRepsOrDuration: 'Bloques de 45 minutos con descansos planificados',
        restBetweenSetsSec: 90,
        intensity: 'maxima',
        exercises: [
          {
            name: 'Pliometría reactiva multidireccional con remate aéreo',
            sets: 4,
            reps: 6,
            equipment: 'peso_corporal',
            coachingCue: 'Muévete como el agua. Sin dudas en la toma de decisión motora.',
            isPlyometric: true
          },
          {
            name: 'Isometría articular profunda y descompresión de columna',
            sets: 3,
            durationSec: 60,
            equipment: 'peso_corporal',
            coachingCue: 'Enfoca la mente en calmar el sistema nervioso central.',
            isPlyometric: false
          }
        ]
      }
    ]
  }
};

// ─── Daily Readiness Check-in Evaluator ───────────────────────
/**
 * Evaluates the athlete's daily readiness check-in before practice.
 *
 * Rules:
 *  - Auto-reduce volume/plyometrics if:
 *      * sleep < 5h
 *      * energy <= 2
 *      * joint pain present
 *      * >= 4 weekend games
 */
export function evaluateDailyReadiness(
  checkin: DailyReadinessCheckin,
  dna?: AthleteDNA
): ReadinessEvaluationResult {
  const triggers: string[] = [];
  const modifications: string[] = [];
  let score = 100;

  // 1. Sleep Evaluation
  const sleepHours =
    checkin.sleepHours !== undefined
      ? checkin.sleepHours
      : checkin.sleepQuality; // fallback if hours recorded in quality field

  const isLowSleep = sleepHours < 5 || checkin.sleepQuality <= 2;
  if (isLowSleep) {
    score -= 25;
    triggers.push(
      `Sueño insuficiente (${sleepHours}h / calidad ${checkin.sleepQuality}/5): Sistema nervioso central con recuperación incompleta.`
    );
    modifications.push(
      'Reducción inmediata del 40% en volumen de series y eliminación de sprints anaeróbicos lácticos.'
    );
  }

  // 2. Energy Level Evaluation
  const isLowEnergy = checkin.energyLevel <= 2;
  if (isLowEnergy) {
    score -= 25;
    triggers.push(
      `Nivel de energía bajo (${checkin.energyLevel}/5): Fatiga muscular o neuromuscular acumulada.`
    );
    modifications.push(
      'Sustituir series de potencia por tiro estático de baja intensidad y movilidad articular fluida.'
    );
  }

  // 3. Joint Discomfort Evaluation
  const hasJointDiscomfort = Array.isArray(checkin.jointDiscomforts)
    ? checkin.jointDiscomforts.length > 0
    : Boolean(checkin.jointDiscomforts);

  if (hasJointDiscomfort) {
    score -= 30;
    const areas = Array.isArray(checkin.jointDiscomforts)
      ? checkin.jointDiscomforts.join(', ')
      : 'articulaciones reportadas';
    triggers.push(
      `Molestia o dolor articular presente (${areas}): Alerta de sobrecarga en tendón o ligamentos.`
    );
    modifications.push(
      'PROHIBICIÓN TOTAL DE PLIOMETRÍA Y SALTOS. Reemplazar por isometría de bajo impacto (Wall-Sits suaves a 60° y core en suelo).'
    );
  }

  // 4. Weekend Games Overload
  const hasGameOverload = checkin.weekendGamesCount >= 4;
  if (hasGameOverload) {
    score -= 20;
    triggers.push(
      `Sobrecarga de partidos (${checkin.weekendGamesCount} partidos el fin de semana): Carga articular y muscular severa.`
    );
    modifications.push(
      'Protocolo de descarga obligatoria: 50% de volumen, estiramientos miofasciales e hidratación asistida con electrolitos.'
    );
  }

  // Compute final composite metrics
  const clampedScore = Math.max(10, Math.min(100, score));
  const isVolumeReduced = isLowSleep || isLowEnergy || hasJointDiscomfort || hasGameOverload;
  const isPlyometricsBanned = hasJointDiscomfort || hasGameOverload;

  let reductionFactor = 1.0;
  if (isVolumeReduced) {
    reductionFactor = (hasJointDiscomfort && hasGameOverload) ? 0.4 : 0.5;
  }

  let recoveryProtocol: string | undefined;
  if (isVolumeReduced) {
    recoveryProtocol =
      'Protocolo de Regeneración Lobo: 15 min de rodillo miofascial, 20 min de baño de contraste o hielo local en articulaciones afectadas, y reposo de salto vertical por 24 horas.';
  }

  return {
    athleteId: checkin.athleteId,
    date: checkin.date,
    readinessScore: clampedScore,
    isVolumeReduced,
    isPlyometricsBanned,
    reductionFactor,
    fatigueTriggers: triggers,
    suggestedModifications: modifications,
    recommendedRecoveryProtocol: recoveryProtocol
  };
}

// ─── Guardrails Engine ───────────────────────────────────────
export interface GuardrailCheckResult {
  allowedTier: PhysicalTierLevel;
  isTierCapped: boolean;
  isBodyweightOnly: boolean;
  requiresAclWarmup: boolean;
  guardrailNotes: string[];
  aclWarmupRoutine?: WorkoutBlock;
}

/**
 * Validates and enforces physical safety guardrails based on Athlete DNA:
 *  - 10-12 age group: Capped at 'basico', bodyweight only (protect growth plates).
 *  - 13-15 age group: Movement mastery emphasis (deceleration, core anti-rotation, light 2kg loads max).
 *  - Femenil division: Mandatory ACL injury prevention warm-up routine.
 */
export function applyPhysicalGuardrails(
  requestedTier: PhysicalTierLevel,
  dna: AthleteDNA
): GuardrailCheckResult {
  const notes: string[] = [];
  let allowedTier = requestedTier;
  let isTierCapped = false;
  let isBodyweightOnly = false;
  const requiresAclWarmup = dna.gender === 'femenil';

  // 1. Guardrail: 10-12 age group
  if (dna.ageGroup === '10-12' || dna.age <= 12) {
    isBodyweightOnly = true;
    const tierOrder: PhysicalTierLevel[] = [
      'nivel_0',
      'iniciacion',
      'basico',
      'intermedio',
      'avanzado',
      'experto',
      'militar',
      'elite_pro',
      'ultra_instinto'
    ];
    const requestedIndex = tierOrder.indexOf(requestedTier);
    const maxBasicoIndex = tierOrder.indexOf('basico');

    if (requestedIndex > maxBasicoIndex) {
      allowedTier = 'basico';
      isTierCapped = true;
      notes.push(
        'Guardrail 10-12 años activo: Nivel topado a "Básico" para proteger cartílagos de crecimiento y evitar cargas axiales excesivas.'
      );
    }
    notes.push(
      'Protocolo exclusivo de peso corporal (calistenia y balón #6). Prohibidas pesas pesadas o sobrecargas externas mayores a 2 kg.'
    );
  }

  // 2. Guardrail: 13-15 age group
  if (dna.ageGroup === '13-15' || (dna.age >= 13 && dna.age <= 15)) {
    notes.push(
      'Guardrail 13-15 años activo: Enfoque prioritario en maestría del movimiento, alineación articular y desaceleración controlada.'
    );
  }

  // 3. Guardrail: Femenil ACL Prevention
  let aclWarmup: WorkoutBlock | undefined;
  if (requiresAclWarmup) {
    aclWarmup = FEMENIL_ACL_PREVENTION_WARMUP;
    notes.push(
      'Guardrail Femenil activo: Calentamiento obligatorio de prevención de LCA (activación de glúteo medio, control de valgo en rodilla y desaceleración).'
    );
  }

  return {
    allowedTier,
    isTierCapped,
    isBodyweightOnly,
    requiresAclWarmup,
    guardrailNotes: notes,
    aclWarmupRoutine: aclWarmup
  };
}

// ─── Adapted Workout Generator ───────────────────────────────
/**
 * Returns a fully tailored workout block sequence respecting the athlete's
 * physical tier, readiness evaluation, and safety guardrails.
 */
export function generateAdaptedWorkout(
  tier: PhysicalTierLevel,
  checkin?: DailyReadinessCheckin,
  dna?: AthleteDNA
): {
  tierDefinition: PhysicalTierDefinition;
  activeWorkoutBlocks: WorkoutBlock[];
  evaluation?: ReadinessEvaluationResult;
  guardrailNotes: string[];
} {
  // 1. Guardrail check
  let currentTier = tier;
  let guardrailNotes: string[] = [];
  let aclRoutine: WorkoutBlock | undefined;
  let isBodyweightOnly = false;

  if (dna) {
    const guardrailResult = applyPhysicalGuardrails(tier, dna);
    currentTier = guardrailResult.allowedTier;
    guardrailNotes = guardrailResult.guardrailNotes;
    aclRoutine = guardrailResult.aclWarmupRoutine;
    isBodyweightOnly = guardrailResult.isBodyweightOnly;
  }

  const tierDef = PHYSICAL_TIERS[currentTier];

  // 2. Readiness evaluation
  let evaluation: ReadinessEvaluationResult | undefined;
  if (checkin) {
    evaluation = evaluateDailyReadiness(checkin, dna);
  }

  // 3. Filter and adapt workout blocks
  const adaptedBlocks: WorkoutBlock[] = [];

  // Prepend ACL routine if required
  if (aclRoutine) {
    adaptedBlocks.push(aclRoutine);
  }

  for (const block of tierDef.multiModalRoutines) {
    const adaptedExercises: WorkoutExercise[] = [];

    for (const ex of block.exercises) {
      // Rule: If plyometrics are banned due to joint discomfort/overload, skip or substitute
      if (evaluation?.isPlyometricsBanned && ex.isPlyometric) {
        adaptedExercises.push({
          name: `[Adaptación Isométrica] ${ex.name.replace('Saltos', 'Isometría')}`,
          sets: Math.max(2, Math.floor(ex.sets * (evaluation.reductionFactor || 0.5))),
          durationSec: 30,
          equipment: 'peso_corporal',
          coachingCue:
            'Sustitución por molestia articular: Mantén posición isométrica estable sin saltar ni impactar el suelo.',
          isPlyometric: false
        });
        continue;
      }

      // Rule: Bodyweight-only guardrail
      let adaptedEquipment = ex.equipment;
      if (isBodyweightOnly && (ex.equipment === 'mancuernas_2kg' || ex.equipment === 'banda_polea_2kg')) {
        adaptedEquipment = 'peso_corporal';
      }

      // Rule: Volume reduction factor
      const adaptedSets = evaluation?.isVolumeReduced
        ? Math.max(2, Math.round(ex.sets * evaluation.reductionFactor))
        : ex.sets;

      adaptedExercises.push({
        ...ex,
        sets: adaptedSets,
        equipment: adaptedEquipment
      });
    }

    adaptedBlocks.push({
      ...block,
      exercises: adaptedExercises,
      intensity: evaluation?.isVolumeReduced ? 'baja' : block.intensity
    });
  }

  return {
    tierDefinition: tierDef,
    activeWorkoutBlocks: adaptedBlocks,
    evaluation,
    guardrailNotes
  };
}

// ─── Combine Test Evaluators ─────────────────────────────────
/**
 * Evaluates vertical jump performance against official age & gender academy benchmarks.
 */
export function evaluateVerticalJump(
  jumpTest: VerticalJumpTest,
  ageGroup: AthleteDNAAgeGroup,
  gender: AthleteDNAGender
): { classification: string; percentile: number; feedback: string } {
  const jumpCm = jumpTest.verticalJumpCm;

  let percentile = 50;
  let classification = 'Promedio';

  // Benchmark matrix
  if (gender === 'varonil') {
    if (ageGroup === '10-12') {
      if (jumpCm >= 45) { percentile = 95; classification = 'Élite Infantil'; }
      else if (jumpCm >= 35) { percentile = 75; classification = 'Avanzado'; }
      else if (jumpCm >= 25) { percentile = 50; classification = 'En Desarrollo'; }
      else { percentile = 25; classification = 'Iniciación'; }
    } else if (ageGroup === '13-15') {
      if (jumpCm >= 60) { percentile = 95; classification = 'Élite Juvenil'; }
      else if (jumpCm >= 50) { percentile = 80; classification = 'Destacado'; }
      else if (jumpCm >= 38) { percentile = 50; classification = 'Promedio'; }
      else { percentile = 25; classification = 'Base'; }
    } else {
      if (jumpCm >= 75) { percentile = 98; classification = 'Poder NCAA / Pro'; }
      else if (jumpCm >= 62) { percentile = 80; classification = 'Avanzado'; }
      else if (jumpCm >= 50) { percentile = 50; classification = 'Promedio'; }
      else { percentile = 25; classification = 'Base'; }
    }
  } else {
    // Femenil
    if (ageGroup === '10-12') {
      if (jumpCm >= 38) { percentile = 95; classification = 'Élite Infantil'; }
      else if (jumpCm >= 28) { percentile = 75; classification = 'Avanzada'; }
      else { percentile = 50; classification = 'Promedio'; }
    } else if (ageGroup === '13-15') {
      if (jumpCm >= 50) { percentile = 95; classification = 'Élite Juvenil'; }
      else if (jumpCm >= 40) { percentile = 80; classification = 'Destacada'; }
      else { percentile = 50; classification = 'Promedio'; }
    } else {
      if (jumpCm >= 62) { percentile = 98; classification = 'Élite Universitaria'; }
      else if (jumpCm >= 50) { percentile = 80; classification = 'Avanzada'; }
      else { percentile = 50; classification = 'Promedio'; }
    }
  }

  const feedback = `Salto de ${jumpCm} cm (${classification}, Percentil ${percentile}%). Mantén el trabajo de absorción en caída y fuerza de sóleo en Deportivo Carmen Serdán.`;

  return { classification, percentile, feedback };
}

/**
 * Evaluates Wild Wolves official Protocol 55 Shots combine test.
 */
export function evaluateProtocol55Shots(test: Protocol55Shots): {
  rating: string;
  summary: string;
  coachingTips: string[];
} {
  const pct = (test.totalMade / 55) * 100;
  let rating = 'Tirador en Desarrollo';
  const coachingTips: string[] = [];

  if (pct >= 80) {
    rating = 'Francotirador Élite Wild Wolves';
    coachingTips.push('Mantén la cadencia y trabaja velocidad de liberación por debajo de 0.65 segundos.');
  } else if (pct >= 65) {
    rating = 'Tirador Confiable de Rotación';
    coachingTips.push('Refuerza la consistencia del codo a 90° en los 25 triples del protocolo.');
  } else if (pct >= 50) {
    rating = 'Tirador Promesa';
    coachingTips.push('Concéntrate en la profundidad del dip de rodillas para ganar arco en la parábola.');
  } else {
    rating = 'Fundamentos de Mecánica';
    coachingTips.push('Prioriza series de tiro corto a 1 mano pegado al tablero antes de volver a tirar triples.');
  }

  const summary = `Protocolo 55 Tiros: ${test.totalMade}/55 encestados (${pct.toFixed(1)}% TC). TL: ${test.freeThrows.made}/10 | Media: ${test.midRange.made}/20 | Triples: ${test.threePointers.made}/25.`;

  return { rating, summary, coachingTips };
}
