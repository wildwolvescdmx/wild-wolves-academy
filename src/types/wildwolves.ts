export type Division = 'Juvenil' | 'Varonil' | 'Femenil';
export type Position = 'Base' | 'Escolta' | 'Alero' | 'Ala-Pívot' | 'Pívot';
export type DominantHand = 'Derecha' | 'Izquierda' | 'Ambidiestro';

export type CourtZoneId = 
  | 'paint'
  | 'mid_center'
  | 'mid_left'
  | 'mid_right'
  | 'three_corner_left'
  | 'three_wing_left'
  | 'three_top_key'
  | 'three_wing_right'
  | 'three_corner_right'
  | 'restricted_rim'
  | 'short_corner_left'
  | 'short_corner_right'
  | 'elbow_left'
  | 'elbow_right';

export interface ZoneShotStat {
  makes: number;
  attempts: number;
}

export interface PlayerCareerStats {
  fgPct: number;          // TC% (0-100)
  efgPct: number;         // eFG% (0-100)
  threePtPct: number;     // 3P% (0-100)
  ppg: number;            // Puntos por partido
  rpg: number;            // Rebotes por partido
  apg: number;            // Asistencias por partido
  totalShotsMade: number;
  totalShotsAttempted: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  jerseyNumber: number;
  division: Division;
  position: Position;
  heightCm: number;
  weightKg: number;
  dominantHand: DominantHand;
  careerStats: PlayerCareerStats;
  biomechanicsScore: number; // 0-100
  avatarUrl?: string;
  status?: 'active' | 'injured' | 'inactive';
}

export interface ShootingSession {
  id: string;
  playerId: string;
  date: string; // ISO
  zoneStats: Record<CourtZoneId, ZoneShotStat>;
  totalMade: number;
  totalAttempted: number;
  biomechanicsNotes?: string;
  biomechanicsFeedback?: {
    kneeBend: 'Óptima' | 'Insuficiente' | 'Excesiva';
    elbowAlignment: 'Alineado 90°' | 'Codo Abierto' | 'Codo Cerrado';
    releaseHeight: 'Punto Más Alto' | 'Lanzamiento Prematuro' | 'Arco Bajo';
    stability: 'Balance Estable' | 'Desbalance Lateral' | 'Caída Adelante';
  };
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  division: Division;
  presentPlayerIds: string[];
  notes?: string;
}

export interface DrillRoutine {
  id: string;
  title: string;
  category: 'Mecánica de Tiro' | 'Manejo de Balón' | 'Agilidad y Pliometría' | 'Acondicionamiento con Cuerda' | 'Planes por Posición';
  durationMinutes: number;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  intensity: 'Alta' | 'Media' | 'Intensiva';
  targetDivision?: Division | 'Todas';
  description: string;
  instructions: string[];
}

export interface MatchLivePlayerStat {
  playerId: string;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  turnovers: number;
  plusMinus: number;
  fgMade: number;
  fgAttempted: number;
  threeMade: number;
  threeAttempted: number;
}

export interface MatchSession {
  id: string;
  opponent: string;
  division: Division;
  date: string;
  period: number; // 1-4 o OT
  timeRemaining: string; // MM:SS
  scoreWolves: number;
  scoreOpponent: number;
  playerStats: Record<string, MatchLivePlayerStat>;
  isLive: boolean;
}

export interface TournamentTeamStanding {
  teamId: string;
  teamName: string;
  division: Division;
  jj: number; // Juegos Jugados
  jg: number; // Juegos Ganados
  jp: number; // Juegos Perdidos
  pf: number; // Puntos a Favor
  pc: number; // Puntos en Contra
  dif: number; // Diferencia
  pts: number; // Puntos en tabla (2 por JG, 1 por JP)
}
