'use client';

import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

export interface SyncQueueItem {
  id: string;
  table: 'athletes' | 'training_sessions' | 'video_analysis_cards' | 'matches' | 'match_events' | 'pro_payments_ledger' | 'profiles';
  action: 'insert' | 'update' | 'upsert' | 'delete';
  payload: any;
  timestamp: number;
  retryCount: number;
}

const SYNC_QUEUE_KEY = 'wildwolves_sync_queue';
const DB_NAME = 'wildwolves_sync_db';
const STORE_NAME = 'sync_queue';

function openSyncDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB not supported'));
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export type SyncStatusState = 'online_synced' | 'offline_pending' | 'syncing' | 'local_only';

class OfflineSyncEngine {
  private listeners: ((status: SyncStatusState, pendingCount: number) => void)[] = [];
  private isFlushing = false;
  private pendingCount = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.flushQueue());
      window.addEventListener('focus', () => this.flushQueue());
      setTimeout(() => this.updatePendingCount(), 1000);
    }
  }

  public subscribe(cb: (status: SyncStatusState, pendingCount: number) => void) {
    this.listeners.push(cb);
    this.emitStatus();
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb);
    };
  }

  private emitStatus() {
    let status: SyncStatusState = 'local_only';
    if (!isSupabaseConfigured) {
      status = 'local_only';
    } else if (this.isFlushing) {
      status = 'syncing';
    } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
      status = 'offline_pending';
    } else if (this.pendingCount > 0) {
      status = 'offline_pending';
    } else {
      status = 'online_synced';
    }

    this.listeners.forEach(cb => cb(status, this.pendingCount));
  }

  public async enqueue(
    table: SyncQueueItem['table'],
    action: SyncQueueItem['action'],
    payload: any
  ): Promise<void> {
    const item: SyncQueueItem = {
      id: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      table,
      action,
      payload,
      timestamp: Date.now(),
      retryCount: 0,
    };

    try {
      const db = await openSyncDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(item);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      await this.updatePendingCount();
    } catch {
      // Fallback in localStorage
      try {
        const current = JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
        current.push(item);
        localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(current));
        await this.updatePendingCount();
      } catch {}
    }

    // Attempt immediate flush if online
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      this.flushQueue();
    }
  }

  public async updatePendingCount(): Promise<number> {
    let count = 0;
    try {
      const db = await openSyncDb();
      count = await new Promise<number>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.count();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(0);
      });
    } catch {
      try {
        const current = JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
        count = current.length;
      } catch {
        count = 0;
      }
    }
    this.pendingCount = count;
    this.emitStatus();
    return count;
  }

  public async flushQueue(): Promise<void> {
    if (this.isFlushing || !isSupabaseConfigured) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    this.isFlushing = true;
    this.emitStatus();

    try {
      const db = await openSyncDb();
      const items: SyncQueueItem[] = await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });

      for (const item of items) {
        try {
          if (item.action === 'upsert' || item.action === 'insert') {
            const { error } = await supabase.from(item.table).upsert(item.payload);
            if (error) throw error;
          } else if (item.action === 'update') {
            const { id, ...data } = item.payload;
            const { error } = await supabase.from(item.table).update(data).eq('id', id);
            if (error) throw error;
          } else if (item.action === 'delete') {
            const { error } = await supabase.from(item.table).delete().eq('id', item.payload.id);
            if (error) throw error;
          }

          // Delete from IndexedDB upon success
          await new Promise<void>((resolve) => {
            const txDel = db.transaction(STORE_NAME, 'readwrite');
            const storeDel = txDel.objectStore(STORE_NAME);
            const reqDel = storeDel.delete(item.id);
            reqDel.onsuccess = () => resolve();
            reqDel.onerror = () => resolve();
          });
        } catch (itemErr) {
          console.warn(`Sync failed for item ${item.id}:`, itemErr);
          // Increment retry count
          item.retryCount += 1;
          if (item.retryCount >= 5) {
            // Remove poison pill after 5 attempts
            const txDel = db.transaction(STORE_NAME, 'readwrite');
            txDel.objectStore(STORE_NAME).delete(item.id);
          }
        }
      }
    } catch (err) {
      console.warn('Queue flush encountered general error:', err);
    } finally {
      this.isFlushing = false;
      await this.updatePendingCount();
    }
  }
}

export const offlineSyncEngine = new OfflineSyncEngine();
