import {
  DEFAULT_CATEGORIAS,
  DEFAULT_SEDES,
  EMPTY_DATABASE,
  STORAGE_KEYS,
  TABLE_ORDER,
} from './constants';
import { getGestionSupabaseClient } from './supabase';
import type {
  GestionDatabase,
  GestionTableName,
  PendingSyncOp,
  SyncResult,
} from './types';

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function loadLocalDatabase(): GestionDatabase {
  if (!isBrowser()) return EMPTY_DATABASE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.DB);
    if (!raw) {
      return {
        sedes: [...DEFAULT_SEDES],
        categorias: [...DEFAULT_CATEGORIAS],
        alumnos: [],
        asistencias: [],
        productos_tienda: [],
        movimientos_finanzas: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<GestionDatabase>;
    return {
      sedes: Array.isArray(parsed.sedes) && parsed.sedes.length > 0 ? parsed.sedes : [...DEFAULT_SEDES],
      categorias:
        Array.isArray(parsed.categorias) && parsed.categorias.length > 0
          ? parsed.categorias
          : [...DEFAULT_CATEGORIAS],
      alumnos: Array.isArray(parsed.alumnos) ? parsed.alumnos : [],
      asistencias: Array.isArray(parsed.asistencias) ? parsed.asistencias : [],
      productos_tienda: Array.isArray(parsed.productos_tienda) ? parsed.productos_tienda : [],
      movimientos_finanzas: Array.isArray(parsed.movimientos_finanzas)
        ? parsed.movimientos_finanzas
        : [],
    };
  } catch {
    return {
      sedes: [...DEFAULT_SEDES],
      categorias: [...DEFAULT_CATEGORIAS],
      alumnos: [],
      asistencias: [],
      productos_tienda: [],
      movimientos_finanzas: [],
    };
  }
}

export function saveLocalDatabase(db: GestionDatabase): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
  }
}

export function loadPendingOps(): PendingSyncOp[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PENDING_OPS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePendingOps(ops: PendingSyncOp[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.PENDING_OPS, JSON.stringify(ops));
  } catch (err) {
    console.warn('No se pudo guardar cola pendiente:', err);
  }
}

export function loadLastSync(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.LAST_SYNC);
  } catch {
    return null;
  }
}

export function saveLastSync(iso: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.LAST_SYNC, iso);
  } catch {}
}

export function loadSelectedSede(): string {
  if (!isBrowser()) return 'all';
  try {
    return window.localStorage.getItem(STORAGE_KEYS.SELECTED_SEDE) || 'all';
  } catch {
    return 'all';
  }
}

export function saveSelectedSede(sedeId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.SELECTED_SEDE, sedeId);
  } catch {}
}

/** Coalesces repeated mutations to the same table+recordId in the offline queue. */
export function enqueueOp(
  ops: PendingSyncOp[],
  incoming: Omit<PendingSyncOp, 'opId' | 'createdAt' | 'retries'>
): PendingSyncOp[] {
  const filtered = ops.filter(
    (op) => !(op.table === incoming.table && op.recordId === incoming.recordId)
  );
  const next: PendingSyncOp = {
    ...incoming,
    opId: `${incoming.table}:${incoming.recordId}:${Date.now()}`,
    createdAt: new Date().toISOString(),
    retries: 0,
  };
  return [...filtered, next];
}

function getConflictKey(table: GestionTableName): string {
  return table === 'asistencias' ? 'alumno_id,fecha' : 'id';
}

function sanitizePayload(table: GestionTableName, payload: Record<string, unknown>): Record<string, unknown> {
  const clean = { ...payload };
  if (table === 'alumnos') {
    if (clean.fecha_nacimiento === '') clean.fecha_nacimiento = null;
  }
  if (table === 'productos_tienda') {
    if (clean.sede_asignada === '') clean.sede_asignada = null;
  }
  if (table === 'movimientos_finanzas') {
    if (clean.sede_id === '') clean.sede_id = null;
    if (clean.alumno_id === '') clean.alumno_id = null;
    if (clean.producto_id === '') clean.producto_id = null;
    if (clean.asistencia_id === '') clean.asistencia_id = null;
  }
  return clean;
}

export async function pushSingleOp(op: PendingSyncOp): Promise<{ ok: boolean; error?: string }> {
  const supabase = getGestionSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  try {
    if (op.action === 'delete') {
      const { error } = await supabase.from(op.table).delete().eq('id', op.recordId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const payload = sanitizePayload(op.table, op.payload || {});
    const { error } = await supabase
      .from(op.table)
      .upsert(payload, { onConflict: getConflictKey(op.table) });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error de red al sincronizar.',
    };
  }
}

export async function pullDatabaseFromSupabase(): Promise<{
  ok: boolean;
  data?: GestionDatabase;
  error?: string;
}> {
  const supabase = getGestionSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  try {
    const [sedesRes, catRes, alumnosRes, asistRes, prodRes, movRes] = await Promise.all([
      supabase.from('sedes').select('*').order('nombre', { ascending: true }),
      supabase.from('categorias').select('*').order('edad_min', { ascending: true }),
      supabase.from('alumnos').select('*').order('nombre_completo', { ascending: true }),
      supabase.from('asistencias').select('*').order('fecha', { ascending: false }),
      supabase.from('productos_tienda').select('*').order('nombre', { ascending: true }),
      supabase.from('movimientos_finanzas').select('*').order('fecha', { ascending: false }),
    ]);

    const firstError =
      sedesRes.error ||
      catRes.error ||
      alumnosRes.error ||
      asistRes.error ||
      prodRes.error ||
      movRes.error;

    if (firstError) {
      return { ok: false, error: firstError.message };
    }

    const db: GestionDatabase = {
      sedes: sedesRes.data && sedesRes.data.length > 0 ? sedesRes.data : [...DEFAULT_SEDES],
      categorias:
        catRes.data && catRes.data.length > 0 ? catRes.data : [...DEFAULT_CATEGORIAS],
      alumnos: alumnosRes.data || [],
      asistencias: asistRes.data || [],
      productos_tienda: prodRes.data || [],
      movimientos_finanzas: movRes.data || [],
    };

    return { ok: true, data: db };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error al descargar datos de Supabase.',
    };
  }
}

/** Flushes queued offline ops in FK dependency order, then pulls fresh snapshot. */
export async function syncPendingWithSupabase(
  currentOps: PendingSyncOp[]
): Promise<{ result: SyncResult; remainingOps: PendingSyncOp[]; freshDb?: GestionDatabase }> {
  const supabase = getGestionSupabaseClient();
  if (!supabase) {
    return {
      result: {
        success: false,
        pushed: 0,
        failed: currentOps.length,
        pulled: false,
        message: 'Supabase no está configurado en variables de entorno.',
        errors: ['Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY.'],
      },
      remainingOps: currentOps,
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      result: {
        success: false,
        pushed: 0,
        failed: currentOps.length,
        pulled: false,
        message: 'Sin conexión a internet. Los cambios siguen guardados en este dispositivo.',
        errors: [],
      },
      remainingOps: currentOps,
    };
  }

  // Sort upserts in parent->child order; deletes in child->parent order
  const orderIndex = (t: GestionTableName) => TABLE_ORDER.indexOf(t);
  const sortedOps = [...currentOps].sort((a, b) => {
    if (a.action === 'upsert' && b.action === 'delete') return -1;
    if (a.action === 'delete' && b.action === 'upsert') return 1;
    return a.action === 'upsert'
      ? orderIndex(a.table) - orderIndex(b.table)
      : orderIndex(b.table) - orderIndex(a.table);
  });

  const remaining: PendingSyncOp[] = [];
  const errors: string[] = [];
  let pushed = 0;

  for (const op of sortedOps) {
    const res = await pushSingleOp(op);
    if (res.ok) {
      pushed += 1;
    } else {
      remaining.push({
        ...op,
        retries: op.retries + 1,
        lastError: res.error,
      });
      if (res.error) errors.push(`${op.table}: ${res.error}`);
    }
  }

  // Pull fresh state only if queue fully flushed (avoid overwriting unsynced local edits)
  let freshDb: GestionDatabase | undefined;
  let pulled = false;

  if (remaining.length === 0) {
    const pullRes = await pullDatabaseFromSupabase();
    if (pullRes.ok && pullRes.data) {
      freshDb = pullRes.data;
      pulled = true;
      saveLocalDatabase(freshDb);
      saveLastSync(new Date().toISOString());
    } else if (pullRes.error) {
      errors.push(pullRes.error);
    }
  }

  savePendingOps(remaining);

  const success = remaining.length === 0 && errors.length === 0;
  let message = '';
  if (success) {
    message =
      pushed > 0
        ? `Sincronización exitosa: ${pushed} cambio(s) subidos a Supabase.`
        : 'Todo actualizado con Supabase.';
  } else if (remaining.length > 0) {
    message = `${pushed} sincronizados, ${remaining.length} pendiente(s). Revisa conexión o migración SQL.`;
  } else {
    message = `Cambios subidos (${pushed}), pero hubo un aviso al recargar: ${errors[0]}`;
  }

  return {
    result: {
      success,
      pushed,
      failed: remaining.length,
      pulled,
      message,
      errors,
    },
    remainingOps: remaining,
    freshDb,
  };
}

/** Upserts a complete backup database into Supabase in FK dependency order. */
export async function pushFullBackupToSupabase(
  backup: GestionDatabase
): Promise<{ ok: boolean; errors: string[]; pushedTables: number }> {
  const supabase = getGestionSupabaseClient();
  if (!supabase) {
    return { ok: false, errors: ['Supabase no está configurado.'], pushedTables: 0 };
  }

  const errors: string[] = [];
  let pushedTables = 0;

  for (const table of TABLE_ORDER) {
    const rows = backup[table];
    if (!rows || rows.length === 0) {
      pushedTables += 1;
      continue;
    }

    const sanitized = rows.map((r) =>
      sanitizePayload(table, r as unknown as Record<string, unknown>)
    );

    const chunkSize = 200;
    let tableOk = true;
    for (let i = 0; i < sanitized.length; i += chunkSize) {
      const chunk = sanitized.slice(i, i + chunkSize);
      const { error } = await supabase
        .from(table)
        .upsert(chunk, { onConflict: getConflictKey(table) });
      if (error) {
        errors.push(`${table}: ${error.message}`);
        tableOk = false;
        break;
      }
    }
    if (tableOk) pushedTables += 1;
  }

  return { ok: errors.length === 0, errors, pushedTables };
}
