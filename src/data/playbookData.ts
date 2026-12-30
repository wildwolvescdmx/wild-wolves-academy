import { TacticalPlay } from '../types/wildwolves';

export const OFFICIAL_WILD_WOLVES_PLAYBOOK: TacticalPlay[] = [
  // --- JUGADAS OFENSIVAS ---
  {
    id: 'off_5_out',
    name: '5-Out Motion (Espacio Total)',
    type: 'ofensiva',
    category: 'Ofensiva de Espaciado',
    description: 'Sistema base ofensivo de Wild Wolves. 5 jugadores en el perímetro para abrir líneas de penetración y tiros de esquina.',
    keyPoints: [
      'Pase y corte hacia el aro obligatorio (Pass and Cut).',
      'Si cortas y no recibes, llena la esquina contraria.',
      'Lectura de ayuda defensiva para pase extra a la esquina.'
    ],
    initialOffense: {
      1: { x: 50, y: 78 }, // Base (Top)
      2: { x: 20, y: 65 }, // Escolta (Wing Izq)
      3: { x: 80, y: 65 }, // Alero (Wing Der)
      4: { x: 12, y: 22 }, // Ala-Pívot (Esquina Izq)
      5: { x: 88, y: 22 }, // Pívot (Esquina Der)
    },
    initialDefense: {
      1: { x: 50, y: 72 },
      2: { x: 24, y: 60 },
      3: { x: 76, y: 60 },
      4: { x: 18, y: 24 },
      5: { x: 82, y: 24 },
    },
    steps: [
      {
        stepNumber: 1,
        description: 'Pase del Base (1) al Escolta (2). El Base inicia corte backdoor explosivo directo al aro.',
        offensivePositions: {
          1: { x: 45, y: 40 },
          2: { x: 20, y: 65 },
          3: { x: 80, y: 65 },
          4: { x: 12, y: 22 },
          5: { x: 88, y: 22 },
        },
        defensivePositions: {
          1: { x: 44, y: 45 },
          2: { x: 22, y: 62 },
          3: { x: 70, y: 55 },
          4: { x: 20, y: 24 },
          5: { x: 75, y: 30 },
        },
        ballHolderNumber: 2
      },
      {
        stepNumber: 2,
        description: 'Si 1 no recibe la bandeja, sale hacia la esquina derecha. 5 sube a reemplazar en el ala derecha.',
        offensivePositions: {
          1: { x: 90, y: 18 },
          2: { x: 22, y: 60 },
          3: { x: 70, y: 75 },
          4: { x: 14, y: 24 },
          5: { x: 82, y: 58 },
        },
        defensivePositions: {
          1: { x: 85, y: 20 },
          2: { x: 25, y: 58 },
          3: { x: 65, y: 70 },
          4: { x: 20, y: 25 },
          5: { x: 78, y: 52 },
        },
        ballHolderNumber: 2
      },
      {
        stepNumber: 3,
        description: '2 ataca la pintura con mano derecha, atrae ayuda de X5 y asiste pase de bolsillo a 1 en la esquina para triple.',
        offensivePositions: {
          1: { x: 92, y: 16 },
          2: { x: 42, y: 32 },
          3: { x: 60, y: 75 },
          4: { x: 15, y: 24 },
          5: { x: 65, y: 40 },
        },
        defensivePositions: {
          1: { x: 80, y: 22 },
          2: { x: 44, y: 34 },
          3: { x: 58, y: 68 },
          4: { x: 26, y: 28 },
          5: { x: 50, y: 30 },
        },
        ballHolderNumber: 1
      }
    ]
  },
  {
    id: 'off_pick_and_roll',
    name: 'Pick & Roll Central (Lobo Alpha)',
    type: 'ofensiva',
    category: 'Bloqueo Directo',
    description: 'Bloqueo frontal de Pívot (5) sobre el defensor del Base (1). Genera ventaja numérica 2 vs 1 inmediata.',
    keyPoints: [
      'El Pívot debe fijar los pies sólidamente en ángulo de 45° antes del contacto.',
      'El Base debe pasar hombro con hombro rozando el bloqueo.',
      'Roll agresivo al aro con manos listas para recibir pase picado.'
    ],
    initialOffense: {
      1: { x: 50, y: 76 },
      2: { x: 14, y: 55 },
      3: { x: 86, y: 55 },
      4: { x: 12, y: 18 },
      5: { x: 52, y: 52 },
    },
    initialDefense: {
      1: { x: 50, y: 71 },
      2: { x: 18, y: 53 },
      3: { x: 82, y: 53 },
      4: { x: 16, y: 20 },
      5: { x: 52, y: 45 },
    },
    steps: [
      {
        stepNumber: 1,
        description: '5 sube al perímetro a colocar pantalla ciega a X1. 1 engaña con cambio de ritmo hacia la derecha.',
        offensivePositions: {
          1: { x: 50, y: 74 },
          2: { x: 14, y: 55 },
          3: { x: 86, y: 55 },
          4: { x: 12, y: 18 },
          5: { x: 52, y: 72 },
        },
        defensivePositions: {
          1: { x: 50, y: 70 },
          2: { x: 18, y: 53 },
          3: { x: 82, y: 53 },
          4: { x: 16, y: 20 },
          5: { x: 54, y: 64 },
        },
        ballHolderNumber: 1
      },
      {
        stepNumber: 2,
        description: '1 penetra hacia el codo derecho. X1 queda atorado en la pantalla; 5 rueda agresivamente (Roll) al aro.',
        offensivePositions: {
          1: { x: 65, y: 52 },
          2: { x: 12, y: 55 },
          3: { x: 88, y: 35 },
          4: { x: 12, y: 18 },
          5: { x: 50, y: 35 },
        },
        defensivePositions: {
          1: { x: 58, y: 58 },
          2: { x: 18, y: 52 },
          3: { x: 80, y: 40 },
          4: { x: 18, y: 20 },
          5: { x: 60, y: 45 },
        },
        ballHolderNumber: 1
      },
      {
        stepNumber: 3,
        description: '1 asiste con pase picado (Pocket Pass) a 5 para clavada/flotadora sin marca debajo del aro.',
        offensivePositions: {
          1: { x: 62, y: 45 },
          2: { x: 12, y: 55 },
          3: { x: 88, y: 25 },
          4: { x: 12, y: 18 },
          5: { x: 50, y: 20 },
        },
        defensivePositions: {
          1: { x: 58, y: 52 },
          2: { x: 22, y: 48 },
          3: { x: 78, y: 30 },
          4: { x: 24, y: 22 },
          5: { x: 52, y: 26 },
        },
        ballHolderNumber: 5
      }
    ]
  },
  {
    id: 'off_transition',
    name: 'Salida Rápida / Transición 3 Carriles',
    type: 'ofensiva',
    category: 'Contraataque',
    description: 'Contraataque feroz Wild Wolves tras rebote defensivo. Salida en menos de 4 segundos.',
    keyPoints: [
      'Reboteador gira inmediatamente al exterior buscando al base.',
      'Los aleros corren por la línea de banda hasta la esquina contraria.',
      'Pase largo adelante (Outlet) siempre preferido sobre driblear.'
    ],
    initialOffense: {
      1: { x: 45, y: 25 },
      2: { x: 15, y: 40 },
      3: { x: 85, y: 40 },
      4: { x: 50, y: 15 },
      5: { x: 55, y: 20 },
    },
    initialDefense: {
      1: { x: 48, y: 30 },
      2: { x: 22, y: 45 },
      3: { x: 78, y: 45 },
      4: { x: 45, y: 20 },
      5: { x: 58, y: 25 },
    },
    steps: [
      {
        stepNumber: 1,
        description: '4 asegura el rebote y pasa el balón a 1 que corta por el centro con velocidad.',
        offensivePositions: {
          1: { x: 50, y: 45 },
          2: { x: 12, y: 55 },
          3: { x: 88, y: 55 },
          4: { x: 48, y: 25 },
          5: { x: 52, y: 35 },
        },
        defensivePositions: {
          1: { x: 50, y: 40 },
          2: { x: 25, y: 52 },
          3: { x: 75, y: 52 },
          4: { x: 45, y: 30 },
          5: { x: 55, y: 32 },
        },
        ballHolderNumber: 1
      },
      {
        stepNumber: 2,
        description: '1 cruza la mitad de la cancha y lanza pase flotado a 3 que desborda al defensor en sprint abierto.',
        offensivePositions: {
          1: { x: 50, y: 70 },
          2: { x: 12, y: 78 },
          3: { x: 85, y: 80 },
          4: { x: 45, y: 50 },
          5: { x: 52, y: 55 },
        },
        defensivePositions: {
          1: { x: 50, y: 65 },
          2: { x: 20, y: 72 },
          3: { x: 78, y: 75 },
          4: { x: 45, y: 45 },
          5: { x: 52, y: 48 },
        },
        ballHolderNumber: 3
      },
      {
        stepNumber: 3,
        description: '3 ataca el aro a máxima velocidad y remata en bandeja en bandeja pasada de mano derecha.',
        offensivePositions: {
          1: { x: 45, y: 75 },
          2: { x: 14, y: 85 },
          3: { x: 60, y: 92 },
          4: { x: 40, y: 65 },
          5: { x: 50, y: 70 },
        },
        defensivePositions: {
          1: { x: 46, y: 70 },
          2: { x: 20, y: 80 },
          3: { x: 58, y: 88 },
          4: { x: 42, y: 60 },
          5: { x: 50, y: 65 },
        },
        ballHolderNumber: 3
      }
    ]
  },
  {
    id: 'off_vs_zone_23',
    name: 'Ataque vs. Zona 2-3 (Sobrecarga & High Post)',
    type: 'ofensiva',
    category: 'Contra Defensa Zonal',
    description: 'Movimiento táctico para quebrar la zona 2-3 colocando a 4 en el Tiro Libre (High Post) y sobrecargando una esquina.',
    keyPoints: [
      'Hacer que la zona colapse pasando al tiro libre (poste alto).',
      'Pase adentro - pase afuera (Inside-Out) para tiro liberado.',
      'Fijar a los dos defensores de arriba con pases rápidos de lado a lado.'
    ],
    initialOffense: {
      1: { x: 50, y: 75 },
      2: { x: 20, y: 65 },
      3: { x: 80, y: 65 },
      4: { x: 50, y: 48 }, // High Post
      5: { x: 88, y: 20 }, // Short Corner
    },
    initialDefense: {
      1: { x: 38, y: 60 }, // Frontguard izq
      2: { x: 62, y: 60 }, // Frontguard der
      3: { x: 20, y: 30 }, // Alero bajo izq
      4: { x: 50, y: 28 }, // Centro bajo
      5: { x: 80, y: 30 }, // Alero bajo der
    },
    steps: [
      {
        stepNumber: 1,
        description: '1 pasa el balón a 3 en el ala derecha. Esto obliga al defensor bajo X5 a salir a marcar.',
        offensivePositions: {
          1: { x: 42, y: 72 },
          2: { x: 18, y: 65 },
          3: { x: 82, y: 60 },
          4: { x: 50, y: 48 },
          5: { x: 88, y: 22 },
        },
        defensivePositions: {
          1: { x: 32, y: 58 },
          2: { x: 55, y: 60 },
          3: { x: 24, y: 30 },
          4: { x: 48, y: 30 },
          5: { x: 78, y: 52 },
        },
        ballHolderNumber: 3
      },
      {
        stepNumber: 2,
        description: '3 asiste rápidamente a 4 en la línea de tiro libre. El centro X4 sube a tapar.',
        offensivePositions: {
          1: { x: 40, y: 72 },
          2: { x: 18, y: 65 },
          3: { x: 84, y: 55 },
          4: { x: 52, y: 46 },
          5: { x: 82, y: 20 },
        },
        defensivePositions: {
          1: { x: 34, y: 55 },
          2: { x: 56, y: 55 },
          3: { x: 28, y: 32 },
          4: { x: 52, y: 38 },
          5: { x: 75, y: 45 },
        },
        ballHolderNumber: 4
      },
      {
        stepNumber: 3,
        description: '4 pasa en corte alto-bajo (Hi-Lo) a 5 que corta detrás de la zona para bandeja fácil.',
        offensivePositions: {
          1: { x: 40, y: 72 },
          2: { x: 18, y: 65 },
          3: { x: 85, y: 50 },
          4: { x: 52, y: 45 },
          5: { x: 55, y: 20 },
        },
        defensivePositions: {
          1: { x: 38, y: 52 },
          2: { x: 54, y: 52 },
          3: { x: 32, y: 28 },
          4: { x: 52, y: 35 },
          5: { x: 68, y: 35 },
        },
        ballHolderNumber: 5
      }
    ]
  },
  {
    id: 'off_blob',
    name: 'Saque de Fondo BLOB (Stack Lobo)',
    type: 'ofensiva',
    category: 'Saque de Fondo',
    description: 'Alineación en columna (Stack) bajo el aro. Genera opciones múltiples en menos de 5 segundos.',
    keyPoints: [
      'El sacador 1 debe esperar a que se completen las pantallas antes de soltar el balón.',
      'El tirador 2 sale a la esquina con bloqueo ciego de 5.',
      'El poste 4 busca sellar a su hombre para tiro interior directo.'
    ],
    initialOffense: {
      1: { x: 50, y: 5 },  // Sacador fuera del campo
      2: { x: 50, y: 20 }, // Tirador en stack
      3: { x: 50, y: 30 }, // Stack medio
      4: { x: 50, y: 40 }, // Stack alto
      5: { x: 50, y: 50 }, // Bloqueador alto
    },
    initialDefense: {
      1: { x: 50, y: 10 },
      2: { x: 44, y: 22 },
      3: { x: 56, y: 32 },
      4: { x: 44, y: 42 },
      5: { x: 56, y: 52 },
    },
    steps: [
      {
        stepNumber: 1,
        description: '5 y 4 abren pantalla doble. 2 corre alrededor hacia la esquina contraria (Three-Point Corner).',
        offensivePositions: {
          1: { x: 50, y: 5 },
          2: { x: 85, y: 15 },
          3: { x: 25, y: 35 },
          4: { x: 42, y: 32 },
          5: { x: 56, y: 32 },
        },
        defensivePositions: {
          1: { x: 50, y: 10 },
          2: { x: 76, y: 18 },
          3: { x: 30, y: 38 },
          4: { x: 40, y: 28 },
          5: { x: 58, y: 38 },
        },
        ballHolderNumber: 1
      },
      {
        stepNumber: 2,
        description: '4 gira (Seal) sellando a su defensor dentro del semicírculo. 1 asiste pase elevado directo al aro para canasta segura.',
        offensivePositions: {
          1: { x: 50, y: 5 },
          2: { x: 88, y: 15 },
          3: { x: 20, y: 40 },
          4: { x: 48, y: 16 },
          5: { x: 60, y: 40 },
        },
        defensivePositions: {
          1: { x: 50, y: 10 },
          2: { x: 82, y: 16 },
          3: { x: 25, y: 40 },
          4: { x: 48, y: 20 },
          5: { x: 62, y: 42 },
        },
        ballHolderNumber: 4
      }
    ]
  },

  // --- JUGADAS DEFENSIVAS ---
  {
    id: 'def_man_help',
    name: 'Defensa Individual + Lado de Ayuda (Man-to-Man Wolves)',
    type: 'defensiva',
    category: 'Defensa Base Individual',
    description: 'Presión asfixiante al hombre con balón, con rotación en lado débil en posición de pistola.',
    keyPoints: [
      'Balón presionado: un brazo de distancia, manos activas.',
      'Lado débil (a 2 pases): un pie en la pintura, viendo balón y atacante.',
      'Comunicación constante de bloqueos y ayudas a viva voz.'
    ],
    initialOffense: {
      1: { x: 50, y: 75 },
      2: { x: 18, y: 60 },
      3: { x: 82, y: 60 },
      4: { x: 15, y: 25 },
      5: { x: 85, y: 25 },
    },
    initialDefense: {
      1: { x: 50, y: 70 },
      2: { x: 22, y: 58 },
      3: { x: 76, y: 58 },
      4: { x: 20, y: 28 },
      5: { x: 78, y: 28 },
    },
    steps: [
      {
        stepNumber: 1,
        description: 'El balón pasa a 3 en la derecha. X3 presiona el tiro. X2 y X4 colapsan al centro cerrando la pintura (Help Side).',
        offensivePositions: {
          1: { x: 45, y: 72 },
          2: { x: 18, y: 60 },
          3: { x: 84, y: 55 },
          4: { x: 15, y: 25 },
          5: { x: 82, y: 25 },
        },
        defensivePositions: {
          1: { x: 50, y: 68 },
          2: { x: 35, y: 50 }, // Triángulo de ayuda
          3: { x: 80, y: 52 }, // Presión directa
          4: { x: 30, y: 30 }, // Ayuda profunda
          5: { x: 78, y: 27 },
        },
        ballHolderNumber: 3
      },
      {
        stepNumber: 2,
        description: '3 intenta penetrar al aro. X5 sale a plantar carga defensiva; X4 cubre el pase al poste 5 (Rotación X).',
        offensivePositions: {
          1: { x: 45, y: 72 },
          2: { x: 18, y: 60 },
          3: { x: 65, y: 35 },
          4: { x: 15, y: 25 },
          5: { x: 78, y: 20 },
        },
        defensivePositions: {
          1: { x: 48, y: 65 },
          2: { x: 32, y: 45 },
          3: { x: 68, y: 38 },
          4: { x: 68, y: 22 }, // Rota a defender el corte de 5
          5: { x: 58, y: 30 }, // Planto de carga
        },
        ballHolderNumber: 3
      }
    ]
  },
  {
    id: 'def_zone_23',
    name: 'Defensa Zonal 2-3 (Muro Carmen Serdán)',
    type: 'defensiva',
    category: 'Zona Perimetral & Rebote',
    description: 'Estructura clásica para proteger la pintura contra equipos con penetradores atléticos y forzar tiro exterior.',
    keyPoints: [
      'Los 2 guardias superiores impiden pases al poste alto (Tiro Libre).',
      'Los 3 jugadores inferiores dominan el rebote defensivo cerrando el cerco.',
      'Pase a la esquina: el alero bajo salta inmediatamente con manos arriba.'
    ],
    initialOffense: {
      1: { x: 50, y: 75 },
      2: { x: 20, y: 60 },
      3: { x: 80, y: 60 },
      4: { x: 14, y: 20 },
      5: { x: 86, y: 20 },
    },
    initialDefense: {
      1: { x: 40, y: 62 },
      2: { x: 60, y: 62 },
      3: { x: 24, y: 30 },
      4: { x: 50, y: 26 },
      5: { x: 76, y: 30 },
    },
    steps: [
      {
        stepNumber: 1,
        description: 'Ataque pasa a 2. X1 sale a cerrar el tiro; X2 se posiciona en el poste alto para negar el pase central.',
        offensivePositions: {
          1: { x: 48, y: 72 },
          2: { x: 18, y: 58 },
          3: { x: 80, y: 60 },
          4: { x: 14, y: 20 },
          5: { x: 86, y: 20 },
        },
        defensivePositions: {
          1: { x: 24, y: 55 },
          2: { x: 50, y: 55 },
          3: { x: 22, y: 28 },
          4: { x: 46, y: 26 },
          5: { x: 72, y: 28 },
        },
        ballHolderNumber: 2
      },
      {
        stepNumber: 2,
        description: 'Balón a esquina 4. X3 vuela a tapar tiro; X4 cubre el semicírculo y X1 desciende al codo.',
        offensivePositions: {
          1: { x: 42, y: 70 },
          2: { x: 20, y: 55 },
          3: { x: 80, y: 60 },
          4: { x: 12, y: 16 },
          5: { x: 86, y: 20 },
        },
        defensivePositions: {
          1: { x: 28, y: 45 },
          2: { x: 50, y: 50 },
          3: { x: 16, y: 18 },
          4: { x: 38, y: 24 },
          5: { x: 65, y: 26 },
        },
        ballHolderNumber: 4
      }
    ]
  },
  {
    id: 'def_press_1211',
    name: 'Presión Toda Cancha 1-2-1-1 (Trampa Feroz)',
    type: 'defensiva',
    category: 'Presión y Trampas',
    description: 'Presión de cuerpo entero en toda la cancha para forzar violación de 8 segundos o robos en media duela.',
    keyPoints: [
      'El punta 1 orienta al sacador hacia una de las esquinas laterales.',
      '2 y 3 atrapan de inmediato en la línea de media cancha con los pies juntos.',
      'El safety 5 cuida la canasta de pases largos sobre la cabeza.'
    ],
    initialOffense: {
      1: { x: 50, y: 8 },  // Sacador rival
      2: { x: 30, y: 22 },
      3: { x: 70, y: 22 },
      4: { x: 45, y: 50 },
      5: { x: 50, y: 75 },
    },
    initialDefense: {
      1: { x: 50, y: 14 }, // Punta
      2: { x: 28, y: 35 }, // Ala izq
      3: { x: 72, y: 35 }, // Ala der
      4: { x: 50, y: 58 }, // Interceptor central
      5: { x: 50, y: 82 }, // Portero / Safety
    },
    steps: [
      {
        stepNumber: 1,
        description: 'Rival saca a 2 en la esquina. X1 y X2 corren a cerrar un doble marcaje hermético (Trap) sin dar foul.',
        offensivePositions: {
          1: { x: 50, y: 12 },
          2: { x: 20, y: 20 },
          3: { x: 75, y: 25 },
          4: { x: 45, y: 50 },
          5: { x: 50, y: 75 },
        },
        defensivePositions: {
          1: { x: 24, y: 18 }, // Cierra línea de fondo
          2: { x: 20, y: 24 }, // Cierra pase adelante
          3: { x: 50, y: 35 }, // Anticipa pase de escape
          4: { x: 35, y: 52 }, // Corta pase bombeado
          5: { x: 50, y: 80 },
        },
        ballHolderNumber: 2
      },
      {
        stepNumber: 2,
        description: 'El rival intenta un pase de pánico hacia el centro; X3 intercepta limpiamente en el aire y encesta en bandeja.',
        offensivePositions: {
          1: { x: 50, y: 14 },
          2: { x: 20, y: 20 },
          3: { x: 70, y: 28 },
          4: { x: 45, y: 48 },
          5: { x: 50, y: 75 },
        },
        defensivePositions: {
          1: { x: 24, y: 18 },
          2: { x: 20, y: 24 },
          3: { x: 45, y: 30 }, // Robo de balón
          4: { x: 38, y: 48 },
          5: { x: 50, y: 80 },
        },
        ballHolderNumber: 3
      }
    ]
  }
];
