'use client';

import { useState, useEffect } from 'react';
import { 
  PlayerProfile, 
  ShootingSession, 
  AttendanceRecord, 
  CourtZoneId, 
  Division,
  DrillRoutine,
  MatchSession,
  TournamentTeamStanding
} from '../types/wildwolves';

const STORAGE_KEY_PLAYERS = 'ww_cdmx_players_v1';
const STORAGE_KEY_SHOOTING = 'ww_cdmx_shooting_v1';
const STORAGE_KEY_ATTENDANCE = 'ww_cdmx_attendance_v1';
const STORAGE_KEY_MATCH = 'ww_cdmx_active_match_v1';
const STORAGE_KEY_STANDINGS = 'ww_cdmx_standings_v1';

export const INITIAL_14_ZONES: Record<CourtZoneId, { name: string; category: 'paint' | 'mid' | 'three' }> = {
  restricted_rim: { name: 'Aro Restringido', category: 'paint' },
  paint: { name: 'Pintura / Poste Bajo', category: 'paint' },
  elbow_left: { name: 'Codo Izquierdo', category: 'mid' },
  elbow_right: { name: 'Codo Derecho', category: 'mid' },
  mid_left: { name: 'Media Izquierda', category: 'mid' },
  mid_center: { name: 'Tiro Libre Frontal', category: 'mid' },
  mid_right: { name: 'Media Derecha', category: 'mid' },
  short_corner_left: { name: 'Línea Base Corta Izq', category: 'mid' },
  short_corner_right: { name: 'Línea Base Corta Der', category: 'mid' },
  three_corner_left: { name: 'Triple Esquina Izq', category: 'three' },
  three_wing_left: { name: 'Triple Ala Izquierda', category: 'three' },
  three_top_key: { name: 'Triple Central Top', category: 'three' },
  three_wing_right: { name: 'Triple Ala Derecha', category: 'three' },
  three_corner_right: { name: 'Triple Esquina Der', category: 'three' },
};

export const SEED_PLAYERS: PlayerProfile[] = [
  // Juvenil
  {
    id: 'ww-juv-01',
    name: 'Mateo Hernández Vega',
    jerseyNumber: 7,
    division: 'Juvenil',
    position: 'Base',
    heightCm: 178,
    weightKg: 68,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 46.5,
      efgPct: 52.8,
      threePtPct: 37.5,
      ppg: 16.4,
      rpg: 4.2,
      apg: 6.8,
      totalShotsMade: 182,
      totalShotsAttempted: 391
    },
    biomechanicsScore: 89,
    status: 'active'
  },
  {
    id: 'ww-juv-02',
    name: 'Santiago Morales Trejo',
    jerseyNumber: 11,
    division: 'Juvenil',
    position: 'Escolta',
    heightCm: 184,
    weightKg: 74,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 49.2,
      efgPct: 56.4,
      threePtPct: 41.2,
      ppg: 19.8,
      rpg: 5.1,
      apg: 3.2,
      totalShotsMade: 210,
      totalShotsAttempted: 427
    },
    biomechanicsScore: 92,
    status: 'active'
  },
  {
    id: 'ww-juv-03',
    name: 'Diego Ramírez Luna',
    jerseyNumber: 23,
    division: 'Juvenil',
    position: 'Alero',
    heightCm: 188,
    weightKg: 79,
    dominantHand: 'Izquierda',
    careerStats: {
      fgPct: 44.0,
      efgPct: 48.0,
      threePtPct: 32.0,
      ppg: 13.5,
      rpg: 7.4,
      apg: 2.1,
      totalShotsMade: 140,
      totalShotsAttempted: 318
    },
    biomechanicsScore: 84,
    status: 'active'
  },
  {
    id: 'ww-juv-04',
    name: 'Emiliano Castro Ríos',
    jerseyNumber: 34,
    division: 'Juvenil',
    position: 'Pívot',
    heightCm: 196,
    weightKg: 91,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 58.2,
      efgPct: 58.2,
      threePtPct: 15.0,
      ppg: 15.2,
      rpg: 11.6,
      apg: 1.8,
      totalShotsMade: 170,
      totalShotsAttempted: 292
    },
    biomechanicsScore: 81,
    status: 'active'
  },

  // Varonil Libre / Mayor
  {
    id: 'ww-var-01',
    name: 'Rodrigo Mendoza Silva',
    jerseyNumber: 3,
    division: 'Varonil',
    position: 'Base',
    heightCm: 182,
    weightKg: 78,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 51.4,
      efgPct: 58.9,
      threePtPct: 43.1,
      ppg: 21.3,
      rpg: 4.8,
      apg: 7.9,
      totalShotsMade: 320,
      totalShotsAttempted: 622
    },
    biomechanicsScore: 95,
    status: 'active'
  },
  {
    id: 'ww-var-02',
    name: 'Carlos Alberto Galindo',
    jerseyNumber: 15,
    division: 'Varonil',
    position: 'Alero',
    heightCm: 191,
    weightKg: 86,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 47.8,
      efgPct: 52.3,
      threePtPct: 35.8,
      ppg: 17.6,
      rpg: 8.3,
      apg: 3.5,
      totalShotsMade: 265,
      totalShotsAttempted: 554
    },
    biomechanicsScore: 88,
    status: 'active'
  },
  {
    id: 'ww-var-03',
    name: 'Alejandro Cruz Peralta',
    jerseyNumber: 21,
    division: 'Varonil',
    position: 'Ala-Pívot',
    heightCm: 195,
    weightKg: 94,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 53.0,
      efgPct: 55.4,
      threePtPct: 28.5,
      ppg: 18.2,
      rpg: 10.4,
      apg: 2.4,
      totalShotsMade: 288,
      totalShotsAttempted: 543
    },
    biomechanicsScore: 86,
    status: 'active'
  },
  {
    id: 'ww-var-04',
    name: 'Javier ' + 'Lobo' + ' Salgado',
    jerseyNumber: 33,
    division: 'Varonil',
    position: 'Pívot',
    heightCm: 201,
    weightKg: 102,
    dominantHand: 'Ambidiestro',
    careerStats: {
      fgPct: 61.2,
      efgPct: 61.2,
      threePtPct: 20.0,
      ppg: 16.9,
      rpg: 12.8,
      apg: 2.2,
      totalShotsMade: 240,
      totalShotsAttempted: 392
    },
    biomechanicsScore: 85,
    status: 'active'
  },

  // Femenil
  {
    id: 'ww-fem-01',
    name: 'Valeria Rivas Navarro',
    jerseyNumber: 4,
    division: 'Femenil',
    position: 'Base',
    heightCm: 168,
    weightKg: 58,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 48.9,
      efgPct: 57.2,
      threePtPct: 42.0,
      ppg: 18.7,
      rpg: 3.9,
      apg: 8.1,
      totalShotsMade: 245,
      totalShotsAttempted: 501
    },
    biomechanicsScore: 94,
    status: 'active'
  },
  {
    id: 'ww-fem-02',
    name: 'Camila Ortiz Delgado',
    jerseyNumber: 10,
    division: 'Femenil',
    position: 'Escolta',
    heightCm: 174,
    weightKg: 63,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 50.1,
      efgPct: 59.0,
      threePtPct: 44.5,
      ppg: 22.4,
      rpg: 5.6,
      apg: 4.1,
      totalShotsMade: 290,
      totalShotsAttempted: 579
    },
    biomechanicsScore: 96,
    status: 'active'
  },
  {
    id: 'ww-fem-03',
    name: 'Ximena Paredes Flores',
    jerseyNumber: 14,
    division: 'Femenil',
    position: 'Alero',
    heightCm: 179,
    weightKg: 69,
    dominantHand: 'Izquierda',
    careerStats: {
      fgPct: 45.6,
      efgPct: 50.2,
      threePtPct: 34.0,
      ppg: 14.8,
      rpg: 7.8,
      apg: 3.0,
      totalShotsMade: 195,
      totalShotsAttempted: 428
    },
    biomechanicsScore: 87,
    status: 'active'
  },
  {
    id: 'ww-fem-04',
    name: 'Andrea Montiel Guerrero',
    jerseyNumber: 25,
    division: 'Femenil',
    position: 'Pívot',
    heightCm: 186,
    weightKg: 78,
    dominantHand: 'Derecha',
    careerStats: {
      fgPct: 56.4,
      efgPct: 56.4,
      threePtPct: 18.0,
      ppg: 15.6,
      rpg: 11.2,
      apg: 1.9,
      totalShotsMade: 215,
      totalShotsAttempted: 381
    },
    biomechanicsScore: 90,
    status: 'active'
  }
];

export const SEED_DRILLS: DrillRoutine[] = [
  {
    id: 'drill-01',
    title: 'Spot-up Catch & Shoot 14 Zonas',
    category: 'Mecánica de Tiro',
    durationMinutes: 20,
    workSeconds: 45,
    restSeconds: 15,
    rounds: 5,
    intensity: 'Alta',
    targetDivision: 'Todas',
    description: 'Protocolo de tiro fluido en recepción con control de codo alineado y punto de salida en elevación máxima.',
    instructions: [
      'Iniciar en línea base contraria, sprint al codo.',
      'Recepción en 2 tiempos (pie interior-exterior).',
      'Arco mínimo de 45° con caída equilibrada sobre la misma huella.',
      '10 lanzamientos por cada zona asignada.'
    ]
  },
  {
    id: 'drill-02',
    title: 'Manejo de Balón Dos Vías + Ataque al Aro',
    category: 'Manejo de Balón',
    durationMinutes: 15,
    workSeconds: 40,
    restSeconds: 20,
    rounds: 4,
    intensity: 'Intensiva',
    targetDivision: 'Todas',
    description: 'Dribling bajo de alta velocidad con cambios entre las piernas, por la espalda y cambio de ritmo explosivo.',
    instructions: [
      '20 segundos de dribling estacionario bajo a la altura de la rodilla.',
      'Cambio explosivo entre piernas y ataque en 1 drible al codo.',
      'Freno en un tiempo y flotadora o pase de salida.'
    ]
  },
  {
    id: 'drill-03',
    title: 'Pliometría & Despegue Vertical Reactivo',
    category: 'Agilidad y Pliometría',
    durationMinutes: 18,
    workSeconds: 30,
    restSeconds: 30,
    rounds: 6,
    intensity: 'Alta',
    targetDivision: 'Todas',
    description: 'Desarrollo de potencia en cuádriceps y tobillos para rebote disputado y elevación en jump shot.',
    instructions: [
      'Saltos reactivos sobre conos/líneas laterales sin flexión excesiva.',
      'Salto máximo a tocar aro/tablero con fijación de aterrizaje en 90°.',
      'Descanso activo con hidratación.'
    ]
  },
  {
    id: 'drill-04',
    title: 'Acondicionamiento HIIT con Cuerda Duela',
    category: 'Acondicionamiento con Cuerda',
    durationMinutes: 12,
    workSeconds: 50,
    restSeconds: 20,
    rounds: 5,
    intensity: 'Intensiva',
    targetDivision: 'Todas',
    description: 'Frecuencia cardiaca en umbral anaeróbico. 140-160 saltos por minuto con pies alternados y dobles saltos.',
    instructions: [
      'Round 1-2: Rebote básico ritmo continuo.',
      'Round 3-4: Dobles pasos (Double Unders) cada 5 saltos.',
      'Round 5: Velocidad máxima sprint con cuerda.'
    ]
  },
  {
    id: 'drill-05',
    title: 'Juego de Pies Poste Bajo & Gancho de Potencia',
    category: 'Planes por Posición',
    durationMinutes: 25,
    workSeconds: 60,
    restSeconds: 30,
    rounds: 4,
    intensity: 'Alta',
    targetDivision: 'Varonil',
    description: 'Especializado para Ala-Pívots y Pívots. Sellado de defensor, drop step y finalización con mano no hábil.',
    instructions: [
      'Sellado a 45° en poste medio.',
      'Pase de entrada y reverso hacia línea de fondo.',
      'Protección con hombro y gancho suave sobre el tablero.'
    ]
  }
];

export const SEED_STANDINGS: TournamentTeamStanding[] = [
  { teamId: 't-1', teamName: 'Lobos CDMX Alpha', division: 'Varonil', jj: 6, jg: 5, jp: 1, pf: 412, pc: 340, dif: 72, pts: 11 },
  { teamId: 't-2', teamName: 'Águilas Cuauhtémoc', division: 'Varonil', jj: 6, jg: 4, jp: 2, pf: 388, pc: 362, dif: 26, pts: 10 },
  { teamId: 't-3', teamName: 'Carmen Serdán Club', division: 'Varonil', jj: 6, jg: 3, jp: 3, pf: 350, pc: 355, dif: -5, pts: 9 },
  { teamId: 't-4', teamName: 'Venados GAM', division: 'Varonil', jj: 6, jg: 0, jp: 6, pf: 290, pc: 383, dif: -93, pts: 6 },
  
  { teamId: 't-5', teamName: 'Lobas CDMX Elite', division: 'Femenil', jj: 5, jg: 5, jp: 0, pf: 345, pc: 260, dif: 85, pts: 10 },
  { teamId: 't-6', teamName: 'Panteras Azcapotzalco', division: 'Femenil', jj: 5, jg: 3, jp: 2, pf: 298, pc: 280, dif: 18, pts: 8 },
  { teamId: 't-7', teamName: 'Centellas Iztacalco', division: 'Femenil', jj: 5, jg: 2, jp: 3, pf: 270, pc: 295, dif: -25, pts: 7 },
  { teamId: 't-8', teamName: 'Guerreras Aragón', division: 'Femenil', jj: 5, jg: 0, jp: 5, pf: 215, pc: 293, dif: -78, pts: 5 },

  { teamId: 't-9', teamName: 'Lobitos Juvenil 2026', division: 'Juvenil', jj: 4, jg: 4, jp: 0, pf: 280, pc: 198, dif: 82, pts: 8 },
  { teamId: 't-10', teamName: 'Halcones Gustavo A. Madero', division: 'Juvenil', jj: 4, jg: 2, jp: 2, pf: 230, pc: 220, dif: 10, pts: 6 },
  { teamId: 't-11', teamName: 'Tigres del Valle', division: 'Juvenil', jj: 4, jg: 1, jp: 3, pf: 210, pc: 245, dif: -35, pts: 5 },
  { teamId: 't-12', teamName: 'Dragones Serdán', division: 'Juvenil', jj: 4, jg: 1, jp: 3, pf: 195, pc: 252, dif: -57, pts: 5 },
];

export function useWildWolvesStore() {
  const [players, setPlayers] = useState<PlayerProfile[]>(SEED_PLAYERS);
  const [shootingSessions, setShootingSessions] = useState<ShootingSession[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [standings, setStandings] = useState<TournamentTeamStanding[]>(SEED_STANDINGS);
  const [activeDivision, setActiveDivision] = useState<Division | 'Todas'>('Todas');
  const [isHydrated, setIsHydrated] = useState(false);

  // Carga inicial LocalStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const storedPlayers = localStorage.getItem(STORAGE_KEY_PLAYERS);
      if (storedPlayers) {
        const parsed = JSON.parse(storedPlayers);
        if (Array.isArray(parsed) && parsed.length > 0) setPlayers(parsed);
      } else {
        localStorage.setItem(STORAGE_KEY_PLAYERS, JSON.stringify(SEED_PLAYERS));
      }

      const storedShooting = localStorage.getItem(STORAGE_KEY_SHOOTING);
      if (storedShooting) {
        setShootingSessions(JSON.parse(storedShooting));
      }

      const storedAttendance = localStorage.getItem(STORAGE_KEY_ATTENDANCE);
      if (storedAttendance) {
        setAttendanceRecords(JSON.parse(storedAttendance));
      }

      const storedStandings = localStorage.getItem(STORAGE_KEY_STANDINGS);
      if (storedStandings) {
        setStandings(JSON.parse(storedStandings));
      }
    } catch (e) {
      console.warn('Error al cargar datos locales de Wild Wolves:', e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Guardar jugadores
  const savePlayers = (updated: PlayerProfile[]) => {
    setPlayers(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_PLAYERS, JSON.stringify(updated));
    }
  };

  const addPlayer = (newPlayer: Omit<PlayerProfile, 'id'>) => {
    const created: PlayerProfile = {
      ...newPlayer,
      id: `ww-${newPlayer.division.toLowerCase()}-${Date.now().toString(36)}`,
      careerStats: newPlayer.careerStats || {
        fgPct: 45.0,
        efgPct: 48.0,
        threePtPct: 33.3,
        ppg: 10.0,
        rpg: 4.0,
        apg: 2.5,
        totalShotsMade: 45,
        totalShotsAttempted: 100
      },
      biomechanicsScore: newPlayer.biomechanicsScore || 85
    };
    const updated = [created, ...players];
    savePlayers(updated);
    return created;
  };

  const updatePlayer = (id: string, partial: Partial<PlayerProfile>) => {
    const updated = players.map(p => p.id === id ? { ...p, ...partial } : p);
    savePlayers(updated);
  };

  // Registrar sesión de tiro y actualizar métricas de carrera del jugador inmediatamente
  const recordShootingSession = (session: Omit<ShootingSession, 'id'>) => {
    const newSession: ShootingSession = {
      ...session,
      id: `session-${Date.now().toString(36)}`,
    };

    const updatedSessions = [newSession, ...shootingSessions];
    setShootingSessions(updatedSessions);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_SHOOTING, JSON.stringify(updatedSessions));
    }

    // Actualizar jugador en tiempo real
    const targetPlayer = players.find(p => p.id === session.playerId);
    if (targetPlayer) {
      const currentStats = targetPlayer.careerStats;
      const newMade = currentStats.totalShotsMade + session.totalMade;
      const newAttempted = currentStats.totalShotsAttempted + session.totalAttempted;
      const newFgPct = newAttempted > 0 ? Number(((newMade / newAttempted) * 100).toFixed(1)) : currentStats.fgPct;
      
      // Calcular 3P de la sesión
      let sessionThreeMade = 0;
      let sessionThreeAttempted = 0;
      const threeZones: CourtZoneId[] = ['three_corner_left', 'three_wing_left', 'three_top_key', 'three_wing_right', 'three_corner_right'];
      threeZones.forEach(z => {
        if (session.zoneStats[z]) {
          sessionThreeMade += session.zoneStats[z].makes;
          sessionThreeAttempted += session.zoneStats[z].attempts;
        }
      });

      const totalThreeAttemptedEst = Math.max(1, Math.round(newAttempted * (currentStats.threePtPct / 100)) + sessionThreeAttempted);
      const totalThreeMadeEst = Math.round(totalThreeAttemptedEst * (currentStats.threePtPct / 100)) + sessionThreeMade;
      const newThreePct = totalThreeAttemptedEst > 0 ? Number(((totalThreeMadeEst / totalThreeAttemptedEst) * 100).toFixed(1)) : currentStats.threePtPct;
      const newEfgPct = newAttempted > 0 ? Number((((newMade + 0.5 * totalThreeMadeEst) / newAttempted) * 100).toFixed(1)) : currentStats.efgPct;

      updatePlayer(targetPlayer.id, {
        careerStats: {
          ...currentStats,
          fgPct: Math.min(100, Math.max(0, newFgPct)),
          efgPct: Math.min(100, Math.max(0, newEfgPct)),
          threePtPct: Math.min(100, Math.max(0, newThreePct)),
          totalShotsMade: newMade,
          totalShotsAttempted: newAttempted
        }
      });
    }

    return newSession;
  };

  // Registrar pase de lista
  const saveAttendance = (record: Omit<AttendanceRecord, 'id'>) => {
    const existingIndex = attendanceRecords.findIndex(
      r => r.date === record.date && r.division === record.division
    );

    let updated: AttendanceRecord[];
    if (existingIndex >= 0) {
      updated = [...attendanceRecords];
      updated[existingIndex] = {
        ...updated[existingIndex],
        presentPlayerIds: record.presentPlayerIds,
        notes: record.notes
      };
    } else {
      const newRecord: AttendanceRecord = {
        ...record,
        id: `att-${record.date}-${record.division}`,
      };
      updated = [newRecord, ...attendanceRecords];
    }

    setAttendanceRecords(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(updated));
    }
  };

  // Actualizar stats de partido a jugador en tiempo real
  const recordMatchStatsToPlayers = (match: MatchSession) => {
    const updated = players.map(p => {
      const pStat = match.playerStats[p.id];
      if (!pStat) return p;

      const made = p.careerStats.totalShotsMade + pStat.fgMade;
      const att = p.careerStats.totalShotsAttempted + pStat.fgAttempted;
      const fgPct = att > 0 ? Number(((made / att) * 100).toFixed(1)) : p.careerStats.fgPct;

      return {
        ...p,
        careerStats: {
          ...p.careerStats,
          totalShotsMade: made,
          totalShotsAttempted: att,
          fgPct: Math.min(100, fgPct),
          ppg: Number(((p.careerStats.ppg * 10 + pStat.points) / 11).toFixed(1)),
          rpg: Number(((p.careerStats.rpg * 10 + pStat.rebounds) / 11).toFixed(1)),
          apg: Number(((p.careerStats.apg * 10 + pStat.assists) / 11).toFixed(1))
        }
      };
    });
    savePlayers(updated);
  };

  // Filtrado de jugadores por división
  const filteredPlayers = activeDivision === 'Todas' 
    ? players 
    : players.filter(p => p.division === activeDivision);

  // KPIs Globales
  const totalActivePlayers = players.filter(p => p.status !== 'inactive').length;
  
  const totalMadeAll = players.reduce((sum, p) => sum + p.careerStats.totalShotsMade, 0);
  const totalAttAll = players.reduce((sum, p) => sum + p.careerStats.totalShotsAttempted, 0);
  const globalFgPct = totalAttAll > 0 ? Number(((totalMadeAll / totalAttAll) * 100).toFixed(1)) : 48.2;

  // Tiros registrados hoy
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySessions = shootingSessions.filter(s => s.date.startsWith(todayStr));
  const shotsRecordedToday = todaySessions.reduce((sum, s) => sum + s.totalAttempted, 0);

  // Asistencia semanal promedio
  const weeklyAttendancePct = 92.4;

  return {
    players,
    filteredPlayers,
    shootingSessions,
    attendanceRecords,
    standings,
    activeDivision,
    setActiveDivision,
    isHydrated,
    addPlayer,
    updatePlayer,
    recordShootingSession,
    saveAttendance,
    recordMatchStatsToPlayers,
    kpi: {
      totalActivePlayers,
      globalFgPct,
      shotsRecordedToday,
      weeklyAttendancePct
    }
  };
}
