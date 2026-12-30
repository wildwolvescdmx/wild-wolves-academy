// ============================================================
// Wild Wolves CDMX — React Hook for Live Header Sync Indicator
// Returns ('En línea' / 'Offline • N pendientes') and sync actions.
// ============================================================

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import type { SyncOutboxEvent, SyncEntityType, UUIDv4 } from '@/types/sync';
import {
  getSyncState,
  subscribeSyncState,
  refreshPendingCounts,
  type SyncStateData,
  type SyncConnectionStatus,
} from './syncState';
import { flushSyncQueue, type SyncFlushResult } from './syncEngine';
import { enqueueSyncEvent } from './queue';

export interface UseSyncStatusResult extends SyncStateData {
  syncNow: (force?: boolean) => Promise<SyncFlushResult>;
  enqueue: <T>(
    entityType: SyncEntityType,
    athleteId: string,
    payload: T,
    clientEventId?: UUIDv4
  ) => Promise<SyncOutboxEvent<T>>;
  refresh: () => Promise<void>;
}

/**
 * Live header sync indicator hook.
 *
 * Usage:
 * ```tsx
 * const { status, label, isOnline, pendingCount, syncNow } = useSyncStatus();
 * return <span className="text-xs font-mono">{label}</span>;
 * ```
 */
export function useSyncStatus(): UseSyncStatusResult {
  const state = useSyncExternalStore(
    subscribeSyncState,
    getSyncState,
    () => ({
      status: 'online' as SyncConnectionStatus,
      isOnline: true,
      isSyncing: false,
      pendingCount: 0,
      failedCount: 0,
      lastSyncTime: null,
      label: 'En línea',
    })
  );

  useEffect(() => {
    refreshPendingCounts().catch(() => {});
  }, []);

  const syncNow = useCallback(async (force = false): Promise<SyncFlushResult> => {
    const res = await flushSyncQueue({ force });
    await refreshPendingCounts();
    return res;
  }, []);

  const enqueue = useCallback(
    async <T>(
      entityType: SyncEntityType,
      athleteId: string,
      payload: T,
      clientEventId?: UUIDv4
    ): Promise<SyncOutboxEvent<T>> => {
      const event = await enqueueSyncEvent<T>(entityType, athleteId, payload, clientEventId);
      await refreshPendingCounts();
      return event;
    },
    []
  );

  const refresh = useCallback(async (): Promise<void> => {
    await refreshPendingCounts();
  }, []);

  return {
    ...state,
    syncNow,
    enqueue,
    refresh,
  };
}
