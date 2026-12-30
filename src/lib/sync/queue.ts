// ============================================================
// Wild Wolves CDMX — Idempotent Outbox Queue Manager
// Handles queue persistence, atomic grouping, and status transitions.
// ============================================================

import type { SyncOutboxEvent, SyncEntityType, UUIDv4, SyncEventStatus } from '@/types/sync';
import { SYNC_MAX_RETRIES } from '@/types/sync';
import { generateUUIDv4 } from './uuid';
import {
  getAllOutboxEvents,
  saveOutboxEvent,
  saveOutboxEvents,
  deleteOutboxEvents,
  drainLegacyQueues,
} from './idb';

/**
 * Enqueues a new idempotent event into the outbox queue.
 */
export async function enqueueSyncEvent<TPayload>(
  entityType: SyncEntityType,
  athleteId: string,
  payload: TPayload,
  clientEventId?: UUIDv4
): Promise<SyncOutboxEvent<TPayload>> {
  const eventId = clientEventId || generateUUIDv4();

  const event: SyncOutboxEvent<TPayload> = {
    client_event_id: eventId,
    athlete_id: athleteId,
    entity_type: entityType,
    payload,
    status: 'pending',
    retry_count: 0,
    created_at: new Date().toISOString(),
  };

  await saveOutboxEvent(event as SyncOutboxEvent);
  return event;
}

/**
 * Retrieves all events currently in the outbox.
 */
export async function getOutboxQueue(): Promise<SyncOutboxEvent[]> {
  // Ensure any legacy localStorage items are drained
  await drainLegacyQueues();
  return getAllOutboxEvents();
}

/**
 * Returns all events that are eligible for sync:
 * status === 'pending' OR (status === 'failed' AND retry_count < SYNC_MAX_RETRIES)
 */
export async function getPendingEvents(): Promise<SyncOutboxEvent[]> {
  const all = await getOutboxQueue();
  return all.filter(
    (ev) => ev.status === 'pending' || (ev.status === 'failed' && ev.retry_count < SYNC_MAX_RETRIES)
  );
}

/**
 * Groups pending events by athlete_id for atomic per-athlete flushing.
 */
export async function getPendingEventsByAthlete(): Promise<Map<string, SyncOutboxEvent[]>> {
  const pending = await getPendingEvents();
  const map = new Map<string, SyncOutboxEvent[]>();

  for (const ev of pending) {
    const list = map.get(ev.athlete_id) || [];
    list.push(ev);
    map.set(ev.athlete_id, list);
  }

  return map;
}

/**
 * Marks an event as in_flight.
 */
export async function markEventInFlight(eventId: string): Promise<void> {
  const all = await getAllOutboxEvents();
  const target = all.find((ev) => ev.client_event_id === eventId);
  if (target) {
    target.status = 'in_flight';
    target.last_attempted_at = new Date().toISOString();
    await saveOutboxEvent(target);
  }
}

/**
 * Marks an event as successful and records synced_at timestamp.
 */
export async function markEventSuccess(eventId: string): Promise<void> {
  const all = await getAllOutboxEvents();
  const target = all.find((ev) => ev.client_event_id === eventId);
  if (target) {
    target.status = 'success';
    target.synced_at = new Date().toISOString();
    target.last_error = undefined;
    await saveOutboxEvent(target);
  }
}

/**
 * Marks an event as failed and increments retry_count.
 * Automatically transitions to 'dead_letter' if max retries exceeded.
 */
export async function markEventFailed(
  eventId: string,
  errorMsg: string,
  retryCountOverride?: number
): Promise<void> {
  const all = await getAllOutboxEvents();
  const target = all.find((ev) => ev.client_event_id === eventId);
  if (target) {
    const newRetryCount = typeof retryCountOverride === 'number' ? retryCountOverride : target.retry_count + 1;
    target.retry_count = newRetryCount;
    target.last_error = errorMsg;
    target.last_attempted_at = new Date().toISOString();

    if (newRetryCount >= SYNC_MAX_RETRIES) {
      target.status = 'dead_letter';
    } else {
      target.status = 'failed';
    }

    await saveOutboxEvent(target);
  }
}

/**
 * Purges successfully synced events from the local queue to reclaim storage.
 */
export async function purgeSyncedEvents(): Promise<void> {
  const all = await getAllOutboxEvents();
  const successIds = all.filter((ev) => ev.status === 'success').map((ev) => ev.client_event_id);
  if (successIds.length > 0) {
    await deleteOutboxEvents(successIds);
  }
}
