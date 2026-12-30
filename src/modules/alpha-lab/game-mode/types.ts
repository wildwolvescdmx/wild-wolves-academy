// ============================================================
// Wild Wolves CDMX — Game Mode & Box Score Types
// STAGE 0 Canonical Game Contracts
// ============================================================

import { CourtZoneId } from '@/types/wildwolves';

export type GameQuarter = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'TE';

export type GamePlayType = 
  | '2PT_MAKE'
  | '3PT_MAKE'
  | 'FT_MAKE'
  | '2PT_MISS'
  | '3PT_MISS'
  | 'FT_MISS'
  | 'ASSIST'
  | 'REBOUND_OFF'
  | 'REBOUND_DEF'
  | 'STEAL'
  | 'BLOCK'
  | 'FOUL'
  | 'TURNOVER_VIOLATION'
  | 'WHISTLE_EVENT'
  | 'RIVAL_2PT'
  | 'RIVAL_3PT';

export interface GamePlayLog {
  id: string;
  timestampSec: number;
  gameClock: string; // e.g. "08:42"
  quarter: GameQuarter;
  playType: GamePlayType;
  athleteId?: string;
  jerseyNumber?: number;
  athleteName?: string;
  zoneId?: CourtZoneId;
  pointsAdded: number;
  notes?: string;
  isRivalPlay?: boolean;
}

export interface PlayerBoxScoreStats {
  athleteId: string;
  name: string;
  jerseyNumber: number;
  points: number;
  fgMakes: number;
  fgAttempts: number;
  threeMakes: number;
  threeAttempts: number;
  ftMakes: number;
  ftAttempts: number;
  assists: number;
  rebounds: number;
  steals: number;
  blocks: number;
  fouls: number;
  turnovers: number;
  effectiveFgPct: number; // eFG%
}

export interface MatchSessionState {
  id: string;
  opponentName: string;
  category: string; // e.g. "Juvenil Varonil"
  quarter: GameQuarter;
  gameClockSeconds: number; // e.g. 600 (10:00)
  isClockRunning: boolean;
  wildWolvesScore: number;
  opponentScore: number;
  activeFivePlayerIds: string[]; // Exactly 5 IDs
  plays: GamePlayLog[];
  isMatchFinalized: boolean;
  recordedVideoUrl?: string;
  startTime: number;
  endTime?: number;
}
