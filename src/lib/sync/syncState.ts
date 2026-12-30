// ============================================================
// Wild Wolves CDMX — Reactive Sync State Store
// Powers the live header sync indicator: ('En línea' / 'Offline • N pendientes')
// ============================================================

import type { SyncOutboxEvent } from '@/types/sync';
import { getOutboxQueue } from './queue';

export type SyncConnectionStatus = 'online' | 'offline' | 'syncing' | 'error';

export interface SyncStateData {
  status: SyncConnectionStatus;
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  failedCount: number;
  lastSyncTime: string | null;
  label: string;
}

type SyncStateListener = (state: SyncStateData) => void;

function computeLabel(isOnline: boolean, isSyncing: boolean, pendingCount: number): string {
  if (isSyncing) {
    return pendingCount > 0 ? `Sincronizando... (${pendingCount} restantes)` : 'Sincronizando...';
  }
  if (!isOnline) {
    return pendingCount > 0 ? `Offline • ${pendingCount} pendientes` : 'Offline';
  }
  if (pendingCount > 0) {
    return `En línea • ${pendingCount} pendientes`;
  }
  return 'En línea';
}

function computeStatus(isOnline: boolean, isSyncing: boolean, failedCount: number): SyncConnectionStatus {
  if (isSyncing) return 'syncing';
  if (!isOnline) return 'offline';
  if (failedCount > 0) return 'error';
  return 'online';
}

let currentState: SyncStateData = {
  status: typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline',
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isSyncing: false,
  pendingCount: 0,
  failedCount: 0,
  lastSyncTime: null,
  label: typeof navigator !== 'undefined' && !navigator.onLine ? 'Offline' : 'En línea',
};

const listeners = new Set<SyncStateListener>();

export function getSyncState(): SyncStateData {
  return currentState;
}

export function subscribeSyncState(listener: SyncStateListener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

export function updateSyncState(patch: Partial<Omit<SyncStateData, 'label' | 'status'>>): void {
  const isOnline = patch.isOnline ?? currentState.isOnline;
  const isSyncing = patch.isSyncing ?? currentState.isSyncing;
  const pendingCount = patch.pendingCount ?? currentState.pendingCount;
  const failedCount = patch.failedCount ?? currentState.failedCount;
  const lastSyncTime = patch.lastSyncTime ?? currentState.lastSyncTime;

  const label = computeLabel(isOnline, isSyncing, pendingCount);
  const status = computeStatus(isOnline, isSyncing, failedCount);

  currentState = {
    status,
    isOnline,
    isSyncing,
    pendingCount,
    failedCount,
    lastSyncTime,
    label,
  };

  listeners.forEach((fn) => {
    try {
      fn(currentState);
    } catch (err) {
      console.warn('Sync listener error:', err);
    }
  });
}

/**
 * Refreshes pending count from IndexedDB / LocalStorage outbox.
 */
export async function refreshPendingCounts(): Promise<void> {
  try {
    const queue = await getOutboxQueue();
    const pending = queue.filter((e) => e.status === 'pending' || e.status === 'in_flight');
    const failed = queue.filter((e) => e.status === 'failed' || e.status === 'dead_letter');

    updateSyncState({
      pendingCount: pending.length,
      failedCount: failed.length,
    });
  } catch (err) {
    console.warn('Failed refreshing pending counts:', err);
  }
}

// ─── Browser Event Listeners ──────────────────────────────────
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    updateSyncState({ isOnline: true });
    refreshPendingCounts();
  });

  window.addEventListener('offline', () => {
    updateSyncState({ isOnline: false });
    refreshPendingCounts();
  });

  // Initial count check
  refreshPendingCounts().catch(() => {});
}
