// ============================================================
// Wild Wolves CDMX — IndexedDB Outbox Persistence with LocalStorage Fallback
// Stores idempotent outbox events offline.
// ============================================================

import type { SyncOutboxEvent, UUIDv4, SyncEntityType } from '@/types/sync';
import { SYNC_OUTBOX_KEY, SYNC_LEGACY_QUEUE_KEYS } from '@/types/sync';
import { generateUUIDv4 } from './uuid';

const DB_NAME = 'WildWolves_Bunker_DB_v2';
const DB_VERSION = 1;
const STORE_NAME = 'sync_outbox_events';

let dbInstance: IDBDatabase | null = null;

/**
 * Opens or initializes the IndexedDB database.
 * Resolves to null if IndexedDB is not supported in the current environment (e.g. SSR).
 */
export async function openOutboxDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return null;
  }

  if (dbInstance) {
    return dbInstance;
  }

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'client_event_id' });
          store.createIndex('athlete_id', 'athlete_id', { unique: false });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('created_at', 'created_at', { unique: false });
        }
      };

      request.onsuccess = () => {
        dbInstance = request.result;
        dbInstance.onclose = () => {
          dbInstance = null;
        };
        resolve(dbInstance);
      };

      request.onerror = () => {
        console.warn('IndexedDB open error, falling back to LocalStorage:', request.error);
        resolve(null);
      };
    } catch (err) {
      console.warn('IndexedDB initialization failed:', err);
      resolve(null);
    }
  });
}

// ─── LocalStorage Fallback Layer ──────────────────────────────

function readLocalStorageOutbox(): SyncOutboxEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SYNC_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Error reading LocalStorage outbox:', err);
    return [];
  }
}

function writeLocalStorageOutbox(events: SyncOutboxEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SYNC_OUTBOX_KEY, JSON.stringify(events));
  } catch (err) {
    console.warn('Error writing LocalStorage outbox:', err);
  }
}

// ─── Core Outbox CRUD Operations ──────────────────────────────

/**
 * Retrieves all outbox events from IndexedDB (or LocalStorage fallback).
 */
export async function getAllOutboxEvents(): Promise<SyncOutboxEvent[]> {
  const db = await openOutboxDB();
  if (!db) {
    return readLocalStorageOutbox();
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const results = req.result || [];
        resolve(results as SyncOutboxEvent[]);
      };

      req.onerror = () => {
        console.warn('IndexedDB getAll failed, using LocalStorage fallback:', req.error);
        resolve(readLocalStorageOutbox());
      };
    } catch {
      resolve(readLocalStorageOutbox());
    }
  });
}

/**
 * Persists an event to IndexedDB and mirrors to LocalStorage.
 */
export async function saveOutboxEvent(event: SyncOutboxEvent): Promise<void> {
  await saveOutboxEvents([event]);
}

/**
 * Persists multiple events to IndexedDB and mirrors to LocalStorage.
 */
export async function saveOutboxEvents(events: SyncOutboxEvent[]): Promise<void> {
  if (!events || events.length === 0) return;

  // Always keep LocalStorage synchronized for crash resilience
  const currentLocal = readLocalStorageOutbox();
  const map = new Map<string, SyncOutboxEvent>();
  for (const ev of currentLocal) {
    map.set(ev.client_event_id, ev);
  }
  for (const ev of events) {
    map.set(ev.client_event_id, ev);
  }
  writeLocalStorageOutbox(Array.from(map.values()));

  const db = await openOutboxDB();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);

      for (const ev of events) {
        store.put(ev);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        console.warn('IndexedDB put error:', tx.error);
        resolve();
      };
    } catch (err) {
      console.warn('IndexedDB transaction error:', err);
      resolve();
    }
  });
}

/**
 * Deletes specific events by client_event_id.
 */
export async function deleteOutboxEvents(clientEventIds: string[]): Promise<void> {
  if (!clientEventIds || clientEventIds.length === 0) return;
  const idSet = new Set(clientEventIds);

  // Update LocalStorage
  const currentLocal = readLocalStorageOutbox();
  const filtered = currentLocal.filter((ev) => !idSet.has(ev.client_event_id));
  writeLocalStorageOutbox(filtered);

  const db = await openOutboxDB();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);

      for (const id of clientEventIds) {
        store.delete(id);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        console.warn('IndexedDB delete error:', tx.error);
        resolve();
      };
    } catch {
      resolve();
    }
  });
}

/**
 * Clears all events in the outbox.
 */
export async function clearOutbox(): Promise<void> {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(SYNC_OUTBOX_KEY);
  }

  const db = await openOutboxDB();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// ─── Legacy Queue Migration ───────────────────────────────────

/**
 * Drains legacy offline queues and promotes them to canonical SyncOutboxEvent objects.
 * Only clears legacy keys after all events have been safely stored.
 */
export async function drainLegacyQueues(): Promise<SyncOutboxEvent[]> {
  if (typeof window === 'undefined') return [];

  const migratedEvents: SyncOutboxEvent[] = [];

  for (const legacyKey of SYNC_LEGACY_QUEUE_KEYS) {
    try {
      const raw = localStorage.getItem(legacyKey);
      if (!raw) continue;

      const items = JSON.parse(raw);
      if (!Array.isArray(items) || items.length === 0) {
        localStorage.removeItem(legacyKey);
        continue;
      }

      for (const item of items) {
        const payload = item.payload || item;
        const athleteId =
          item.athlete_id ||
          payload.student_id ||
          payload.athlete_id ||
          payload.playerId ||
          item.id ||
          'legacy-unknown-athlete';

        // Infer entity type
        let entityType: SyncEntityType = 'sports_test';
        const typeStr = String(item.type || '').toUpperCase();
        if (typeStr.includes('ATTENDANCE')) {
          entityType = 'attendance_record';
        } else if (typeStr.includes('PAYMENT')) {
          entityType = 'payment_record';
        } else if (typeStr.includes('SHOOTING') || payload.zoneStats) {
          entityType = 'shooting_session';
        } else if (typeStr.includes('BIOMECHANICS')) {
          entityType = 'biomechanics_frame';
        } else if (typeStr.includes('PROFILE')) {
          entityType = 'athlete_profile';
        }

        const clientEventId: UUIDv4 = item.client_event_id || item.id || generateUUIDv4();

        const migratedEvent: SyncOutboxEvent = {
          client_event_id: clientEventId,
          athlete_id: String(athleteId),
          entity_type: entityType,
          payload,
          status: 'pending',
          retry_count: item.retryCount || item.retry_count || 0,
          created_at: item.createdAt || item.created_at || new Date().toISOString(),
          last_attempted_at: item.last_attempted_at,
          last_error: item.lastError || item.last_error,
        };

        migratedEvents.push(migratedEvent);
      }

      // Persist migrated events before deleting legacy key
      if (migratedEvents.length > 0) {
        await saveOutboxEvents(migratedEvents);
      }

      localStorage.removeItem(legacyKey);
    } catch (err) {
      console.warn(`Failed draining legacy queue ${legacyKey}:`, err);
    }
  }

  return migratedEvents;
}
