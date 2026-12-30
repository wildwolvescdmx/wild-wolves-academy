// ============================================================
// Wild Wolves CDMX — Sync & Offline Queue Type Contracts
// STAGE 0 LOCKED — Canonical sync types for the outbox pattern.
// ============================================================

/** UUID v4 string brand — enforced at runtime by the outbox writer */
export type UUIDv4 = string & { readonly __brand: 'UUIDv4' };

// ─── Entity Types ─────────────────────────────────────────────
export type SyncEntityType =
  | 'shooting_session'
  | 'attendance_record'
  | 'biomechanics_frame'
  | 'drill_plan'
  | 'match_session'
  | 'payment_record'
  | 'athlete_profile'
  | 'sports_test';

// ─── Outbox Event Status ──────────────────────────────────────
export type SyncEventStatus =
  | 'pending'      // queued, not yet attempted
  | 'in_flight'    // currently being sent
  | 'success'      // server confirmed receipt (HTTP 200/201)
  | 'failed'       // last attempt failed — will retry if retry_count < MAX
  | 'dead_letter'; // exhausted all retries, requires manual intervention

/**
 * SyncOutboxEvent — idempotent offline outbox record.
 *
 * Design guarantees:
 * - `client_event_id` is a client-generated UUIDv4; the server uses it
 *   as an idempotency key (upsert / ON CONFLICT DO NOTHING).
 * - Events survive app restarts via IndexedDB / localStorage persistence.
 * - `retry_count` is incremented by the sync engine on each failed attempt.
 * - `status` transitions: pending → in_flight → success | failed → dead_letter
 */
export interface SyncOutboxEvent<TPayload = unknown> {
  /** Client-generated UUIDv4 — server idempotency key */
  client_event_id: UUIDv4;
  /** Supabase athlete row id (UUID) */
  athlete_id: string;
  /** Discriminator for server-side routing and table resolution */
  entity_type: SyncEntityType;
  /** The full entity payload to persist on the server */
  payload: TPayload;
  /** Current lifecycle status of this event */
  status: SyncEventStatus;
  /** Number of send attempts made so far (0 = never tried) */
  retry_count: number;
  /** ISO timestamp — when the event was first enqueued on the client */
  created_at: string;
  /** ISO timestamp — last send attempt (undefined if never attempted) */
  last_attempted_at?: string;
  /** HTTP status or error message from the last failed attempt */
  last_error?: string;
  /** ISO timestamp — when status became 'success' */
  synced_at?: string;
}

// ─── Typed Payload Specializations ────────────────────────────
import type { ShootingSession, AttendanceRecord, BiomechanicsFrame, AdaptiveDrillPlan, AthleteProfile } from './wildwolves';

export type ShootingSessionSyncEvent = SyncOutboxEvent<ShootingSession>;
export type AttendanceSyncEvent      = SyncOutboxEvent<AttendanceRecord>;
export type BiomechanicsSyncEvent    = SyncOutboxEvent<BiomechanicsFrame[]>;
export type DrillPlanSyncEvent       = SyncOutboxEvent<AdaptiveDrillPlan>;
export type AthleteProfileSyncEvent  = SyncOutboxEvent<AthleteProfile>;

// ─── Outbox Queue Helpers ─────────────────────────────────────
/** Maximum retry attempts before an event is promoted to dead_letter */
export const SYNC_MAX_RETRIES = 5 as const;

/** LocalStorage / IndexedDB key where the outbox queue is persisted */
export const SYNC_OUTBOX_KEY = 'ww_sync_outbox_v2' as const;

/** Legacy queue keys from previous implementation — drained and migrated on startup */
export const SYNC_LEGACY_QUEUE_KEYS = [
  'ww_offline_sports_tests',
  'ww_offline_queue',
  'wild_wolves_offline_queue',
] as const;

/** Backoff multiplier (ms) for retry scheduling: attempt^2 × BASE_BACKOFF_MS */
export const SYNC_BASE_BACKOFF_MS = 2000 as const;
