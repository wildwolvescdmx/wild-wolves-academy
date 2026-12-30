// ============================================================
// Wild Wolves CDMX — Idol Benchmark Data Registry
// src/ai/brain/idolBenchmarkData.ts
// STAGE 1 — Brain Agent Exclusive File
// ============================================================

import {
  IdolBenchmarkProfile,
  IdolId,
  IdolRoster,
  Position,
} from '../../types/wildwolves';

// ─── Helper: build a full 14-zone ZoneShotStat record ────────
// All values represent career-level attempts/makes per 100 attempts
// proportionally adjusted to our 14-zone model.

const buildIdol = (
  id: IdolId,
  name: string,
  position: Position,
  description: string,
  avatarUrl: string,
  fg: number,
  threePt: number,
  ft: number,
  signatureZone: keyof ReturnType<typeof _blankZones>,
  zones: Partial<Record<string, { makes: number; attempts: number }>>,
  divNorm: { Juvenil: number; Varonil: number; Femenil: number }
): IdolBenchmarkProfile => {
  const full = _blankZones();
  Object.entries(zones).forEach(([k, v]) => {
    if (k in full && v) (full as Record<string, typeof v>)[k] = v;
  });
  return {
    id,
    name,
    position,
    careerPct: { fg, threePt, ft },
    signatureZone: signatureZone as IdolBenchmarkProfile['signatureZone'],
    zoneSplits: full as IdolBenchmarkProfile['zoneSplits'],
    divisionNormalizers: divNorm,
    description,
    avatarUrl,
  };
};

function _blankZones() {
  return {
    paint: { makes: 50, attempts: 100 },
    restricted_rim: { makes: 68, attempts: 100 },
    short_corner_left: { makes: 40, attempts: 100 },
    short_corner_right: { makes: 40, attempts: 100 },
    elbow_left: { makes: 42, attempts: 100 },
    elbow_right: { makes: 42, attempts: 100 },
    mid_center: { makes: 44, attempts: 100 },
    mid_left: { makes: 40, attempts: 100 },
    mid_right: { makes: 40, attempts: 100 },
    three_corner_left: { makes: 36, attempts: 100 },
    three_wing_left: { makes: 34, attempts: 100 },
    three_top_key: { makes: 36, attempts: 100 },
    three_wing_right: { makes: 34, attempts: 100 },
    three_corner_right: { makes: 36, attempts: 100 },
    spot_corner_left: { makes: 36, attempts: 100 },
    spot_wing_left: { makes: 34, attempts: 100 },
    spot_top_key: { makes: 36, attempts: 100 },
    spot_wing_right: { makes: 34, attempts: 100 },
    spot_corner_right: { makes: 36, attempts: 100 },
  };
}

// ─── Idol Data ─────────────────────────────────────────────────

export const IDOL_ROSTER: IdolRoster = {
  curry: buildIdol(
    'curry',
    'Stephen Curry',
    'Base',
    'El mejor tirador de 3 de la historia. Domina el top key y las penetraciones en floater.',
    '/idols/curry.png',
    49.3, 42.8, 91.5,
    'three_top_key',
    {
      paint: { makes: 55, attempts: 100 },
      restricted_rim: { makes: 72, attempts: 100 },
      elbow_left: { makes: 46, attempts: 100 },
      elbow_right: { makes: 47, attempts: 100 },
      mid_center: { makes: 50, attempts: 100 },
      three_corner_left: { makes: 43, attempts: 100 },
      three_wing_left: { makes: 41, attempts: 100 },
      three_top_key: { makes: 43, attempts: 100 },
      three_wing_right: { makes: 42, attempts: 100 },
      three_corner_right: { makes: 43, attempts: 100 },
      spot_corner_left: { makes: 43, attempts: 100 },
      spot_wing_left: { makes: 41, attempts: 100 },
      spot_top_key: { makes: 43, attempts: 100 },
      spot_wing_right: { makes: 42, attempts: 100 },
      spot_corner_right: { makes: 43, attempts: 100 },
    },
    { Juvenil: 0.60, Varonil: 0.80, Femenil: 0.70 }
  ),

  lillard: buildIdol(
    'lillard',
    'Damian Lillard',
    'Base',
    'Especialista en triples desde media cancha. Alto volumen con crea-su-tiro propio.',
    '/idols/lillard.png',
    46.2, 37.1, 92.5,
    'three_top_key',
    {
      paint: { makes: 50, attempts: 100 },
      restricted_rim: { makes: 70, attempts: 100 },
      elbow_left: { makes: 44, attempts: 100 },
      elbow_right: { makes: 45, attempts: 100 },
      three_top_key: { makes: 38, attempts: 100 },
      three_wing_left: { makes: 37, attempts: 100 },
      three_wing_right: { makes: 37, attempts: 100 },
      spot_top_key: { makes: 38, attempts: 100 },
      spot_wing_left: { makes: 37, attempts: 100 },
      spot_wing_right: { makes: 37, attempts: 100 },
    },
    { Juvenil: 0.58, Varonil: 0.78, Femenil: 0.68 }
  ),

  thompson: buildIdol(
    'thompson',
    'Klay Thompson',
    'Escolta',
    'Elite en tiros sin bote (catch-and-shoot). Domina las esquinas y las alas. Balance perfecto.',
    '/idols/thompson.png',
    46.4, 41.9, 85.1,
    'spot_corner_right',
    {
      paint: { makes: 48, attempts: 100 },
      restricted_rim: { makes: 68, attempts: 100 },
      short_corner_left: { makes: 50, attempts: 100 },
      short_corner_right: { makes: 51, attempts: 100 },
      elbow_left: { makes: 46, attempts: 100 },
      elbow_right: { makes: 47, attempts: 100 },
      three_corner_left: { makes: 45, attempts: 100 },
      three_wing_left: { makes: 43, attempts: 100 },
      three_top_key: { makes: 42, attempts: 100 },
      three_wing_right: { makes: 43, attempts: 100 },
      three_corner_right: { makes: 46, attempts: 100 },
      spot_corner_left: { makes: 45, attempts: 100 },
      spot_wing_left: { makes: 43, attempts: 100 },
      spot_top_key: { makes: 42, attempts: 100 },
      spot_wing_right: { makes: 43, attempts: 100 },
      spot_corner_right: { makes: 46, attempts: 100 },
    },
    { Juvenil: 0.60, Varonil: 0.82, Femenil: 0.72 }
  ),

  booker: buildIdol(
    'booker',
    'Devin Booker',
    'Escolta',
    'Tirador de media distancia de élite y anotador clutch. Alto porcentaje de tiro en floaters y mid.',
    '/idols/booker.png',
    49.9, 36.0, 85.7,
    'elbow_right',
    {
      paint: { makes: 58, attempts: 100 },
      restricted_rim: { makes: 74, attempts: 100 },
      short_corner_left: { makes: 46, attempts: 100 },
      short_corner_right: { makes: 47, attempts: 100 },
      elbow_left: { makes: 50, attempts: 100 },
      elbow_right: { makes: 52, attempts: 100 },
      mid_center: { makes: 51, attempts: 100 },
      mid_left: { makes: 48, attempts: 100 },
      mid_right: { makes: 49, attempts: 100 },
      three_corner_left: { makes: 38, attempts: 100 },
      three_wing_left: { makes: 36, attempts: 100 },
      three_top_key: { makes: 37, attempts: 100 },
      three_wing_right: { makes: 36, attempts: 100 },
      three_corner_right: { makes: 38, attempts: 100 },
      spot_corner_left: { makes: 38, attempts: 100 },
      spot_wing_left: { makes: 36, attempts: 100 },
      spot_top_key: { makes: 37, attempts: 100 },
      spot_wing_right: { makes: 36, attempts: 100 },
      spot_corner_right: { makes: 38, attempts: 100 },
    },
    { Juvenil: 0.62, Varonil: 0.82, Femenil: 0.73 }
  ),

  tatum: buildIdol(
    'tatum',
    'Jayson Tatum',
    'Alero',
    'El alero más completo de la generación. Mid-range, 3PT y ataque al aro equilibrado.',
    '/idols/tatum.png',
    47.1, 37.0, 85.6,
    'elbow_left',
    {
      paint: { makes: 55, attempts: 100 },
      restricted_rim: { makes: 70, attempts: 100 },
      short_corner_left: { makes: 46, attempts: 100 },
      short_corner_right: { makes: 46, attempts: 100 },
      elbow_left: { makes: 50, attempts: 100 },
      elbow_right: { makes: 49, attempts: 100 },
      mid_center: { makes: 48, attempts: 100 },
      three_corner_left: { makes: 40, attempts: 100 },
      three_wing_left: { makes: 38, attempts: 100 },
      three_top_key: { makes: 39, attempts: 100 },
      three_wing_right: { makes: 38, attempts: 100 },
      three_corner_right: { makes: 40, attempts: 100 },
      spot_corner_left: { makes: 40, attempts: 100 },
      spot_wing_left: { makes: 38, attempts: 100 },
      spot_top_key: { makes: 39, attempts: 100 },
      spot_wing_right: { makes: 38, attempts: 100 },
      spot_corner_right: { makes: 40, attempts: 100 },
    },
    { Juvenil: 0.60, Varonil: 0.80, Femenil: 0.70 }
  ),

  durant: buildIdol(
    'durant',
    'Kevin Durant',
    'Alero',
    'El anotador más difícil de defender en la historia. 50-40-90 con talla de pívot.',
    '/idols/durant.png',
    53.0, 38.3, 90.5,
    'mid_center',
    {
      paint: { makes: 60, attempts: 100 },
      restricted_rim: { makes: 76, attempts: 100 },
      short_corner_left: { makes: 50, attempts: 100 },
      short_corner_right: { makes: 51, attempts: 100 },
      elbow_left: { makes: 54, attempts: 100 },
      elbow_right: { makes: 55, attempts: 100 },
      mid_center: { makes: 56, attempts: 100 },
      mid_left: { makes: 52, attempts: 100 },
      mid_right: { makes: 53, attempts: 100 },
      three_corner_left: { makes: 40, attempts: 100 },
      three_wing_left: { makes: 38, attempts: 100 },
      three_top_key: { makes: 39, attempts: 100 },
      three_wing_right: { makes: 38, attempts: 100 },
      three_corner_right: { makes: 40, attempts: 100 },
      spot_corner_left: { makes: 40, attempts: 100 },
      spot_wing_left: { makes: 38, attempts: 100 },
      spot_top_key: { makes: 39, attempts: 100 },
      spot_wing_right: { makes: 38, attempts: 100 },
      spot_corner_right: { makes: 40, attempts: 100 },
    },
    { Juvenil: 0.63, Varonil: 0.83, Femenil: 0.73 }
  ),

  jokic: buildIdol(
    'jokic',
    'Nikola Jokić',
    'Pívot',
    'El pívot con mejor visión de juego de la historia. Mid-range, pase y eficiencia de élite.',
    '/idols/jokic.png',
    58.3, 33.7, 81.7,
    'paint',
    {
      paint: { makes: 68, attempts: 100 },
      restricted_rim: { makes: 80, attempts: 100 },
      short_corner_left: { makes: 54, attempts: 100 },
      short_corner_right: { makes: 55, attempts: 100 },
      elbow_left: { makes: 52, attempts: 100 },
      elbow_right: { makes: 53, attempts: 100 },
      mid_center: { makes: 55, attempts: 100 },
      mid_left: { makes: 50, attempts: 100 },
      mid_right: { makes: 51, attempts: 100 },
      three_top_key: { makes: 35, attempts: 100 },
      spot_top_key: { makes: 35, attempts: 100 },
    },
    { Juvenil: 0.62, Varonil: 0.82, Femenil: 0.72 }
  ),

  wembanyama: buildIdol(
    'wembanyama',
    'Victor Wembanyama',
    'Pívot',
    'El unicornio generacional. Bloquea como pívot y tira triples de ala como escolta.',
    '/idols/wembanyama.png',
    47.8, 32.3, 80.0,
    'restricted_rim',
    {
      paint: { makes: 60, attempts: 100 },
      restricted_rim: { makes: 78, attempts: 100 },
      short_corner_left: { makes: 46, attempts: 100 },
      short_corner_right: { makes: 47, attempts: 100 },
      elbow_left: { makes: 46, attempts: 100 },
      elbow_right: { makes: 47, attempts: 100 },
      mid_center: { makes: 48, attempts: 100 },
      three_wing_left: { makes: 34, attempts: 100 },
      three_top_key: { makes: 33, attempts: 100 },
      three_wing_right: { makes: 34, attempts: 100 },
      spot_wing_left: { makes: 34, attempts: 100 },
      spot_top_key: { makes: 33, attempts: 100 },
      spot_wing_right: { makes: 34, attempts: 100 },
    },
    { Juvenil: 0.58, Varonil: 0.78, Femenil: 0.68 }
  ),

  // --- WNBA IDOLS BENCHMARKS ---
  clark: buildIdol(
    'clark',
    'Caitlin Clark',
    'Base',
    'WNBA All-Star & Novata del Año. Rango de triple ilimitado, pick & roll y visión élite.',
    '/idols/clark.png',
    41.7, 34.4, 86.0,
    'three_top_key',
    {
      paint: { makes: 54, attempts: 100 },
      restricted_rim: { makes: 65, attempts: 100 },
      elbow_left: { makes: 44, attempts: 100 },
      elbow_right: { makes: 45, attempts: 100 },
      mid_center: { makes: 46, attempts: 100 },
      three_top_key: { makes: 38, attempts: 100 },
      three_wing_left: { makes: 36, attempts: 100 },
      three_wing_right: { makes: 37, attempts: 100 },
      spot_top_key: { makes: 38, attempts: 100 },
      spot_wing_left: { makes: 36, attempts: 100 },
      spot_wing_right: { makes: 37, attempts: 100 },
    },
    { Juvenil: 0.68, Varonil: 0.82, Femenil: 0.90 }
  ),

  wilson: buildIdol(
    'wilson',
    'A\'ja Wilson',
    'Ala-Pívot',
    'MVP & Campeona WNBA. Imparable en la pintura, mid-range automático y bloqueo vertical.',
    '/idols/wilson.png',
    51.8, 30.5, 83.2,
    'paint',
    {
      paint: { makes: 72, attempts: 100 },
      restricted_rim: { makes: 82, attempts: 100 },
      short_corner_left: { makes: 52, attempts: 100 },
      short_corner_right: { makes: 54, attempts: 100 },
      elbow_left: { makes: 50, attempts: 100 },
      elbow_right: { makes: 51, attempts: 100 },
      mid_center: { makes: 52, attempts: 100 },
      mid_left: { makes: 48, attempts: 100 },
      mid_right: { makes: 49, attempts: 100 },
    },
    { Juvenil: 0.65, Varonil: 0.80, Femenil: 0.92 }
  ),

  ionescu: buildIdol(
    'ionescu',
    'Sabrina Ionescu',
    'Escolta',
    'Récord de triples WNBA. Mecánica de tiro compacta, liberación relámpago y tiros libres perfectos.',
    '/idols/ionescu.png',
    41.5, 36.2, 90.5,
    'three_corner_right',
    {
      paint: { makes: 50, attempts: 100 },
      restricted_rim: { makes: 62, attempts: 100 },
      elbow_left: { makes: 45, attempts: 100 },
      elbow_right: { makes: 46, attempts: 100 },
      three_corner_left: { makes: 42, attempts: 100 },
      three_corner_right: { makes: 43, attempts: 100 },
      three_wing_left: { makes: 37, attempts: 100 },
      three_wing_right: { makes: 38, attempts: 100 },
      spot_corner_left: { makes: 42, attempts: 100 },
      spot_corner_right: { makes: 43, attempts: 100 },
    },
    { Juvenil: 0.67, Varonil: 0.81, Femenil: 0.90 }
  ),

  stewart: buildIdol(
    'stewart',
    'Breanna Stewart',
    'Alero',
    'MVP & 2x Campeona WNBA. Longitud, tiro en suspensión sobre la marca y juego perimetral.',
    '/idols/stewart.png',
    46.2, 35.8, 85.4,
    'elbow_right',
    {
      paint: { makes: 64, attempts: 100 },
      restricted_rim: { makes: 76, attempts: 100 },
      elbow_left: { makes: 48, attempts: 100 },
      elbow_right: { makes: 52, attempts: 100 },
      mid_center: { makes: 49, attempts: 100 },
      three_top_key: { makes: 36, attempts: 100 },
      three_wing_right: { makes: 37, attempts: 100 },
      spot_top_key: { makes: 36, attempts: 100 },
      spot_wing_right: { makes: 37, attempts: 100 },
    },
    { Juvenil: 0.66, Varonil: 0.80, Femenil: 0.91 }
  ),
};

/** Position-to-idol mapping for quick selector filtering */
export const POSITION_IDOLS: Record<string, IdolId[]> = {
  Base: ['curry', 'clark', 'lillard'],
  Escolta: ['thompson', 'ionescu', 'booker'],
  Alero: ['tatum', 'stewart', 'durant'],
  'Ala-Pívot': ['wilson', 'jokic', 'wembanyama'],
  Pívot: ['wilson', 'jokic', 'wembanyama'],
};

/** Returns the position-appropriate idols for the given position */
export function getIdolsForPosition(position: string, gender?: 'varonil' | 'femenil'): IdolId[] {
  if (gender === 'femenil') {
    return ['clark', 'wilson', 'ionescu', 'stewart'];
  }
  return POSITION_IDOLS[position] ?? ['curry', 'clark', 'lillard'];
}
