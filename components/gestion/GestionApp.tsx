'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  generateId,
  getAlumnoMap,
  getSedeMap,
} from '@/lib/gestion/calculations';
import { TABLE_ORDER } from '@/lib/gestion/constants';
import {
  enqueueOp,
  loadLastSync,
  loadLocalDatabase,
  loadPendingOps,
  loadSelectedSede,
  pullDatabaseFromSupabase,
  pushFullBackupToSupabase,
  pushSingleOp,
  saveLastSync,
  saveLocalDatabase,
  savePendingOps,
  saveSelectedSede,
  syncPendingWithSupabase,
} from '@/lib/gestion/store';
import {
  clearLegacyGestionCookies,
  getGestionSupabaseClient,
  isAuthorizedAdminEmail,
  isGestionSupabaseConfigured,
} from '@/lib/gestion/supabase';
import type {
  Alumno,
  Asistencia,
  Categoria,
  GestionDatabase,
  GestionTab,
  GestionTableName,
  MetodoPago,
  MovimientoFinanza,
  PendingSyncOp,
  ProductoTienda,
  Sede,
} from '@/lib/gestion/types';
import { AlumnosModule } from './AlumnosModule';
import { AsistenciaModule } from './AsistenciaModule';
import { AuthGate } from './AuthGate';
import { DashboardModule } from './DashboardModule';
import { FinanzasModule } from './FinanzasModule';
import { GestionShell } from './GestionShell';
import { ReportesModule } from './ReportesModule';
import { RespaldosModule } from './RespaldosModule';
import { TiendaModule } from './TiendaModule';

type AuthStatus = 'loading' | 'unauthenticated' | 'unauthorized' | 'authorized';

interface GestionAppProps {
  initialAuthStatus?: AuthStatus;
  initialUserEmail?: string;
}

interface ToastState {
  type: 'success' | 'warning' | 'error';
  message: string;
}

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of existing) map.set(item.id, item);
  for (const item of incoming) map.set(item.id, item);
  return Array.from(map.values());
}

export function GestionApp({
  initialAuthStatus = 'loading',
  initialUserEmail = '',
}: GestionAppProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatus>(initialAuthStatus);
  const [userEmail, setUserEmail] = useState<string>(initialUserEmail);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<GestionTab>('dashboard');
  const [db, setDb] = useState<GestionDatabase>(() => loadLocalDatabase());
  const [pendingOps, setPendingOps] = useState<PendingSyncOp[]>([]);
  const [selectedSedeId, setSelectedSedeId] = useState<string>('all');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const dbRef = useRef(db);
  dbRef.current = db;
  const opsRef = useRef(pendingOps);
  opsRef.current = pendingOps;
  const wasOfflineRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 5500);
  }, []);

  // Hydrate browser-only state safely after mount
  useEffect(() => {
    setDb(loadLocalDatabase());
    setPendingOps(loadPendingOps());
    setSelectedSedeId(loadSelectedSede());
    setLastSync(loadLastSync());
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const params = new URLSearchParams(window.location.search);
    const urlError =
      params.get('auth_error') || params.get('error_description') || params.get('error');
    if (urlError) {
      setAuthError(urlError);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Strict Google OAuth session check + whitelist
  useEffect(() => {
    if (!isGestionSupabaseConfigured) {
      setAuthStatus('unauthenticated');
      return;
    }
    const supabase = getGestionSupabaseClient();
    if (!supabase) {
      setAuthStatus('unauthenticated');
      return;
    }

    let cancelled = false;

    const evaluateSession = (email?: string | null) => {
      if (cancelled) return;
      if (!email) {
        setUserEmail('');
        setAuthStatus('unauthenticated');
        return;
      }
      setUserEmail(email);
      if (isAuthorizedAdminEmail(email)) {
        setAuthStatus('authorized');
      } else {
        setAuthStatus('unauthorized');
      }
    };

    supabase.auth
      .getUser()
      .then(async ({ data, error }) => {
        if (!error && data?.user) {
          evaluateSession(data.user.email);
          return;
        }
        // Offline-first resilience: allow local cookie session if device has no network
        const offline = typeof navigator !== 'undefined' && !navigator.onLine;
        const isNetworkError =
          Boolean(error?.message) && /fetch|network|offline/i.test(error!.message);
        if (offline || isNetworkError) {
          const { data: sessionData } = await supabase.auth.getSession();
          evaluateSession(sessionData?.session?.user?.email ?? null);
          return;
        }
        evaluateSession(null);
      })
      .catch(async () => {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          evaluateSession(sessionData?.session?.user?.email ?? null);
        } catch {
          evaluateSession(null);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        evaluateSession(null);
        return;
      }
      if (session?.user) {
        evaluateSession(session.user.email ?? null);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  // Initial pull from Supabase once authorized (only when no pending offline ops)
  useEffect(() => {
    if (authStatus !== 'authorized') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const existingOps = loadPendingOps();
    if (existingOps.length > 0) {
      notify(
        'warning',
        `Tienes ${existingOps.length} cambio(s) offline pendientes. Pulsa "Sincronizar" para subirlos.`
      );
      return;
    }

    pullDatabaseFromSupabase().then((res) => {
      if (res.ok && res.data) {
        dbRef.current = res.data;
        setDb(res.data);
        saveLocalDatabase(res.data);
        const nowIso = new Date().toISOString();
        setLastSync(nowIso);
        saveLastSync(nowIso);
      } else if (res.error) {
        notify(
          'warning',
          `Trabajando en modo local. Aviso de Supabase: ${res.error}`
        );
      }
    });
  }, [authStatus, notify]);

  const handleSedeChange = useCallback((sedeId: string) => {
    setSelectedSedeId(sedeId);
    saveSelectedSede(sedeId);
  }, []);

  const commitOps = useCallback(
    async (
      nextDb: GestionDatabase,
      newOps: Array<Omit<PendingSyncOp, 'opId' | 'createdAt' | 'retries'>>,
      successMessage?: string
    ) => {
      // 1. Immediate synchronous ref + local persistence (prevents rapid batch race conditions)
      dbRef.current = nextDb;
      setDb(nextDb);
      saveLocalDatabase(nextDb);

      let updatedQueue = opsRef.current;
      const queuedNow: PendingSyncOp[] = [];
      for (const incoming of newOps) {
        updatedQueue = enqueueOp(updatedQueue, incoming);
        queuedNow.push(updatedQueue[updatedQueue.length - 1]);
      }
      opsRef.current = updatedQueue;
      setPendingOps(updatedQueue);
      savePendingOps(updatedQueue);

      // 2. Best-effort live push when online
      if (typeof navigator !== 'undefined' && navigator.onLine && queuedNow.length > 0) {
        const failedIds = new Set<string>();
        for (const op of queuedNow) {
          const res = await pushSingleOp(op);
          if (!res.ok) {
            failedIds.add(op.opId);
            opsRef.current = opsRef.current.map((q) =>
              q.opId === op.opId ? { ...q, retries: q.retries + 1, lastError: res.error } : q
            );
          } else {
            opsRef.current = opsRef.current.filter((q) => q.opId !== op.opId);
          }
          setPendingOps(opsRef.current);
          savePendingOps(opsRef.current);
        }

        if (failedIds.size === 0) {
          const nowIso = new Date().toISOString();
          setLastSync(nowIso);
          saveLastSync(nowIso);
          if (successMessage) notify('success', successMessage);
        } else {
          notify(
            'warning',
            `${successMessage ? `${successMessage} · ` : ''}Guardado en este dispositivo (pendiente de sincronizar con Supabase).`
          );
        }
      } else if (successMessage) {
        notify('warning', `${successMessage} (modo offline · se guardó en localStorage).`);
      }
    },
    [notify]
  );

  const handleManualSync = useCallback(async () => {
    setSyncing(true);
    try {
      const { result, remainingOps, freshDb } = await syncPendingWithSupabase(opsRef.current);
      opsRef.current = remainingOps;
      setPendingOps(remainingOps);
      if (freshDb) {
        dbRef.current = freshDb;
        setDb(freshDb);
        const nowIso = new Date().toISOString();
        setLastSync(nowIso);
        saveLastSync(nowIso);
      }
      notify(result.success ? 'success' : 'warning', result.message);
    } finally {
      setSyncing(false);
    }
  }, [notify]);

  // Automatic background sync when connection returns from offline
  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      return;
    }
    if (
      wasOfflineRef.current &&
      authStatus === 'authorized' &&
      opsRef.current.length > 0 &&
      !syncing
    ) {
      wasOfflineRef.current = false;
      void handleManualSync();
    }
  }, [authStatus, isOnline, syncing, handleManualSync]);

  const handleSignOut = useCallback(async () => {
    const supabase = getGestionSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearLegacyGestionCookies();
    setUserEmail('');
    setAuthStatus('unauthenticated');
  }, []);

  // --- CRUD HANDLERS ---

  const handleSaveAlumno = useCallback(
    (alumno: Alumno) => {
      const cur = dbRef.current;
      const exists = cur.alumnos.some((a) => a.id === alumno.id);
      const nextAlumnos = exists
        ? cur.alumnos.map((a) => (a.id === alumno.id ? alumno : a))
        : [...cur.alumnos, alumno];

      void commitOps(
        { ...cur, alumnos: nextAlumnos },
        [
          {
            table: 'alumnos',
            action: 'upsert',
            recordId: alumno.id,
            payload: alumno as unknown as Record<string, unknown>,
          },
        ],
        exists ? `Alumno actualizado: ${alumno.nombre_completo}` : `Alumno registrado: ${alumno.nombre_completo}`
      );
    },
    [commitOps]
  );

  const handleToggleAlumnoActivo = useCallback(
    (alumno: Alumno) => {
      const updated: Alumno = { ...alumno, activo: !alumno.activo };
      const cur = dbRef.current;
      const nextAlumnos = cur.alumnos.map((a) => (a.id === alumno.id ? updated : a));

      void commitOps(
        { ...cur, alumnos: nextAlumnos },
        [
          {
            table: 'alumnos',
            action: 'upsert',
            recordId: updated.id,
            payload: updated as unknown as Record<string, unknown>,
          },
        ],
        updated.activo
          ? `Alumno reactivado: ${updated.nombre_completo}`
          : `Baja lógica aplicada: ${updated.nombre_completo}`
      );
    },
    [commitOps]
  );

  const handleSaveCategoria = useCallback(
    (categoria: Categoria) => {
      const cur = dbRef.current;
      const exists = cur.categorias.some((c) => c.id === categoria.id);
      const nextCats = exists
        ? cur.categorias.map((c) => (c.id === categoria.id ? categoria : c))
        : [...cur.categorias, categoria];

      void commitOps(
        { ...cur, categorias: nextCats },
        [
          {
            table: 'categorias',
            action: 'upsert',
            recordId: categoria.id,
            payload: categoria as unknown as Record<string, unknown>,
          },
        ],
        `Categoría guardada: ${categoria.nombre}`
      );
    },
    [commitOps]
  );

  const handleDeleteCategoria = useCallback(
    (categoriaId: string) => {
      const cur = dbRef.current;
      if (cur.alumnos.some((a) => a.categoria_id === categoriaId && a.activo)) {
        notify('warning', 'No puedes eliminar una categoría con alumnos activos.');
        return;
      }
      void commitOps(
        { ...cur, categorias: cur.categorias.filter((c) => c.id !== categoriaId) },
        [{ table: 'categorias', action: 'delete', recordId: categoriaId }],
        'Categoría eliminada.'
      );
    },
    [commitOps, notify]
  );

  const handleSaveSede = useCallback(
    (sede: Sede) => {
      const cur = dbRef.current;
      const nextSedes = cur.sedes.map((s) => (s.id === sede.id ? sede : s));
      void commitOps(
        { ...cur, sedes: nextSedes },
        [
          {
            table: 'sedes',
            action: 'upsert',
            recordId: sede.id,
            payload: sede as unknown as Record<string, unknown>,
          },
        ],
        `Tarifa actualizada para ${sede.nombre}: $${sede.precio_clase_default} MXN`
      );
    },
    [commitOps]
  );

  const handleSaveAsistenciaBatch = useCallback(
    (items: Asistencia[], successMessage?: string) => {
      if (items.length === 0) return;
      const cur = dbRef.current;
      const sedeMap = getSedeMap(cur.sedes);
      const alumnoMap = getAlumnoMap(cur.alumnos);

      let nextAsistencias = [...cur.asistencias];
      let nextMovs = [...cur.movimientos_finanzas];
      const ops: Array<Omit<PendingSyncOp, 'opId' | 'createdAt' | 'retries'>> = [];

      for (const asistencia of items) {
        const sede = sedeMap.get(asistencia.sede_id);
        const alumno = alumnoMap.get(asistencia.alumno_id);

        const existingIdx = nextAsistencias.findIndex(
          (a) =>
            a.id === asistencia.id ||
            (a.alumno_id === asistencia.alumno_id && a.fecha === asistencia.fecha)
        );
        const stableAsistencia: Asistencia =
          existingIdx >= 0
            ? { ...asistencia, id: nextAsistencias[existingIdx].id }
            : asistencia;

        if (existingIdx >= 0) {
          nextAsistencias[existingIdx] = stableAsistencia;
        } else {
          nextAsistencias.push(stableAsistencia);
        }

        ops.push({
          table: 'asistencias',
          action: 'upsert',
          recordId: stableAsistencia.id,
          payload: stableAsistencia as unknown as Record<string, unknown>,
        });

        const existingMov = nextMovs.find((m) => m.asistencia_id === stableAsistencia.id);
        const shouldHaveIncome =
          Boolean(sede?.permite_cobro_clase) &&
          stableAsistencia.presente &&
          stableAsistencia.pagado &&
          (stableAsistencia.metodo_pago === 'Efectivo' ||
            stableAsistencia.metodo_pago === 'Transferencia') &&
          Number(stableAsistencia.monto_cobrado) > 0;

        if (shouldHaveIncome) {
          const mov: MovimientoFinanza = {
            id: existingMov?.id || generateId(),
            fecha: stableAsistencia.fecha,
            tipo: 'Ingreso',
            origen: 'Clase El Tenayo',
            sede_id: stableAsistencia.sede_id,
            alumno_id: stableAsistencia.alumno_id,
            producto_id: null,
            asistencia_id: stableAsistencia.id,
            cantidad: 1,
            concepto: `Clase ${sede?.nombre || 'El Tenayo'} — ${alumno?.nombre_completo || 'Alumno'}`,
            monto_total: Number(stableAsistencia.monto_cobrado),
            metodo_pago: stableAsistencia.metodo_pago,
          };
          nextMovs = existingMov
            ? nextMovs.map((m) => (m.id === existingMov.id ? mov : m))
            : [mov, ...nextMovs];
          ops.push({
            table: 'movimientos_finanzas',
            action: 'upsert',
            recordId: mov.id,
            payload: mov as unknown as Record<string, unknown>,
          });
        } else if (existingMov) {
          nextMovs = nextMovs.filter((m) => m.id !== existingMov.id);
          ops.push({
            table: 'movimientos_finanzas',
            action: 'delete',
            recordId: existingMov.id,
          });
        }
      }

      void commitOps(
        { ...cur, asistencias: nextAsistencias, movimientos_finanzas: nextMovs },
        ops,
        successMessage
      );
    },
    [commitOps]
  );

  const handleSaveAsistencia = useCallback(
    (asistencia: Asistencia) => {
      handleSaveAsistenciaBatch([asistencia]);
    },
    [handleSaveAsistenciaBatch]
  );

  const handleMarkDebtPaid = useCallback(
    (asistenciaId: string, metodoPago: MetodoPago) => {
      const cur = dbRef.current;
      const target = cur.asistencias.find((a) => a.id === asistenciaId);
      if (!target) return;
      const sede = cur.sedes.find((s) => s.id === target.sede_id);
      if (!sede?.permite_cobro_clase) return;

      const amount =
        Number(target.monto_cobrado) > 0
          ? Number(target.monto_cobrado)
          : Number(sede.precio_clase_default) || 40;

      handleSaveAsistencia({
        ...target,
        presente: true,
        pagado: true,
        monto_cobrado: amount,
        metodo_pago: metodoPago,
      });
      notify('success', `Pago registrado en ${metodoPago} ($${amount} MXN).`);
    },
    [handleSaveAsistencia, notify]
  );

  const handleSaveProducto = useCallback(
    (producto: ProductoTienda) => {
      const cur = dbRef.current;
      const exists = cur.productos_tienda.some((p) => p.id === producto.id);
      const nextProds = exists
        ? cur.productos_tienda.map((p) => (p.id === producto.id ? producto : p))
        : [...cur.productos_tienda, producto];

      void commitOps(
        { ...cur, productos_tienda: nextProds },
        [
          {
            table: 'productos_tienda',
            action: 'upsert',
            recordId: producto.id,
            payload: producto as unknown as Record<string, unknown>,
          },
        ],
        exists ? `Producto actualizado: ${producto.nombre}` : `Producto agregado: ${producto.nombre}`
      );
    },
    [commitOps]
  );

  const handleRegisterSale = useCallback(
    (params: {
      producto: ProductoTienda;
      cantidad: number;
      sedeId: string;
      alumnoId: string | null;
      metodoPago: MetodoPago;
      fecha: string;
    }) => {
      const cur = dbRef.current;
      const latestProd =
        cur.productos_tienda.find((p) => p.id === params.producto.id) || params.producto;

      if (params.cantidad > latestProd.stock_actual) {
        notify('error', `Stock insuficiente para ${latestProd.nombre}.`);
        return;
      }

      const updatedProd: ProductoTienda = {
        ...latestProd,
        stock_actual: Math.max(0, latestProd.stock_actual - params.cantidad),
      };
      const alumnoName = params.alumnoId
        ? cur.alumnos.find((a) => a.id === params.alumnoId)?.nombre_completo
        : null;
      const total = Number(latestProd.precio_venta) * params.cantidad;

      const mov: MovimientoFinanza = {
        id: generateId(),
        fecha: params.fecha,
        tipo: 'Ingreso',
        origen: 'Tienda',
        sede_id: params.sedeId,
        alumno_id: params.alumnoId,
        producto_id: latestProd.id,
        asistencia_id: null,
        cantidad: params.cantidad,
        concepto: `Tienda: ${latestProd.nombre} x${params.cantidad}${alumnoName ? ` (${alumnoName})` : ''}`,
        monto_total: total,
        metodo_pago: params.metodoPago,
      };

      const nextDb: GestionDatabase = {
        ...cur,
        productos_tienda: cur.productos_tienda.map((p) =>
          p.id === updatedProd.id ? updatedProd : p
        ),
        movimientos_finanzas: [mov, ...cur.movimientos_finanzas],
      };

      void commitOps(
        nextDb,
        [
          {
            table: 'productos_tienda',
            action: 'upsert',
            recordId: updatedProd.id,
            payload: updatedProd as unknown as Record<string, unknown>,
          },
          {
            table: 'movimientos_finanzas',
            action: 'upsert',
            recordId: mov.id,
            payload: mov as unknown as Record<string, unknown>,
          },
        ],
        `Venta registrada: ${latestProd.nombre} x${params.cantidad} ($${total} MXN)`
      );
    },
    [commitOps, notify]
  );

  const handleSaveMovimiento = useCallback(
    (mov: MovimientoFinanza) => {
      const cur = dbRef.current;
      void commitOps(
        { ...cur, movimientos_finanzas: [mov, ...cur.movimientos_finanzas] },
        [
          {
            table: 'movimientos_finanzas',
            action: 'upsert',
            recordId: mov.id,
            payload: mov as unknown as Record<string, unknown>,
          },
        ],
        `${mov.tipo} registrado: ${mov.concepto}`
      );
    },
    [commitOps]
  );

  const handleDeleteMovimiento = useCallback(
    (id: string) => {
      const cur = dbRef.current;
      void commitOps(
        { ...cur, movimientos_finanzas: cur.movimientos_finanzas.filter((m) => m.id !== id) },
        [{ table: 'movimientos_finanzas', action: 'delete', recordId: id }],
        'Movimiento eliminado.'
      );
    },
    [commitOps]
  );

  const handleRestoreBackup = useCallback(
    async (backup: GestionDatabase) => {
      const cur = dbRef.current;

      // Merge asistencias respecting unique (alumno_id, fecha)
      const asistMap = new Map<string, Asistencia>();
      for (const a of cur.asistencias) asistMap.set(`${a.alumno_id}::${a.fecha}`, a);
      for (const a of backup.asistencias) asistMap.set(`${a.alumno_id}::${a.fecha}`, a);

      const merged: GestionDatabase = {
        sedes: mergeById(cur.sedes, backup.sedes),
        categorias: mergeById(cur.categorias, backup.categorias),
        alumnos: mergeById(cur.alumnos, backup.alumnos),
        productos_tienda: mergeById(cur.productos_tienda, backup.productos_tienda),
        asistencias: Array.from(asistMap.values()),
        movimientos_finanzas: mergeById(cur.movimientos_finanzas, backup.movimientos_finanzas),
      };

      setDb(merged);
      saveLocalDatabase(merged);

      if (typeof navigator !== 'undefined' && navigator.onLine) {
        const res = await pushFullBackupToSupabase(backup);
        if (res.ok) {
          const nowIso = new Date().toISOString();
          setLastSync(nowIso);
          saveLastSync(nowIso);
          notify('success', 'Respaldo restaurado localmente y sincronizado en Supabase.');
          return;
        }
        // Fallback: queue rows for later retry
        let q = opsRef.current;
        for (const table of TABLE_ORDER) {
          for (const row of backup[table]) {
            q = enqueueOp(q, {
              table: table as GestionTableName,
              action: 'upsert',
              recordId: row.id,
              payload: row as unknown as Record<string, unknown>,
            });
          }
        }
        setPendingOps(q);
        savePendingOps(q);
        notify(
          'warning',
          `Respaldo restaurado localmente. Pendiente en Supabase: ${res.errors[0] || 'revisa migración SQL'}`
        );
      } else {
        let q = opsRef.current;
        for (const table of TABLE_ORDER) {
          for (const row of backup[table]) {
            q = enqueueOp(q, {
              table: table as GestionTableName,
              action: 'upsert',
              recordId: row.id,
              payload: row as unknown as Record<string, unknown>,
            });
          }
        }
        setPendingOps(q);
        savePendingOps(q);
        notify(
          'warning',
          'Respaldo restaurado en modo offline. Pulsa Sincronizar cuando tengas internet.'
        );
      }
    },
    [notify]
  );

  // Auth Gate
  if (authStatus !== 'authorized') {
    return (
      <AuthGate
        status={authStatus}
        userEmail={userEmail}
        authError={authError}
        onSignedOut={() => {
          setUserEmail('');
          setAuthStatus('unauthenticated');
        }}
      />
    );
  }

  return (
    <GestionShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      sedes={db.sedes}
      selectedSedeId={selectedSedeId}
      onSedeChange={handleSedeChange}
      isOnline={isOnline}
      pendingCount={pendingOps.length}
      syncing={syncing}
      lastSync={lastSync}
      onSync={handleManualSync}
      userEmail={userEmail}
      onSignOut={handleSignOut}
      toast={toast}
      onDismissToast={() => setToast(null)}
    >
      {activeTab === 'dashboard' && (
        <DashboardModule
          db={db}
          selectedSedeId={selectedSedeId}
          onNavigate={setActiveTab}
          onMarkDebtPaid={handleMarkDebtPaid}
        />
      )}

      {activeTab === 'alumnos' && (
        <AlumnosModule
          db={db}
          selectedSedeId={selectedSedeId}
          onSaveAlumno={handleSaveAlumno}
          onToggleAlumnoActivo={handleToggleAlumnoActivo}
          onSaveCategoria={handleSaveCategoria}
          onDeleteCategoria={handleDeleteCategoria}
          onSaveSede={handleSaveSede}
        />
      )}

      {activeTab === 'asistencia' && (
        <AsistenciaModule
          db={db}
          selectedSedeId={selectedSedeId}
          onSaveAsistencia={handleSaveAsistencia}
          onSaveAsistenciaBatch={handleSaveAsistenciaBatch}
          onNavigateToAlumnos={() => setActiveTab('alumnos')}
        />
      )}

      {activeTab === 'tienda' && (
        <TiendaModule
          db={db}
          selectedSedeId={selectedSedeId}
          onSaveProducto={handleSaveProducto}
          onRegisterSale={handleRegisterSale}
        />
      )}

      {activeTab === 'finanzas' && (
        <FinanzasModule
          db={db}
          selectedSedeId={selectedSedeId}
          onSaveMovimiento={handleSaveMovimiento}
          onDeleteMovimiento={handleDeleteMovimiento}
        />
      )}

      {activeTab === 'reportes' && (
        <ReportesModule db={db} selectedSedeId={selectedSedeId} onNotify={notify} />
      )}

      {activeTab === 'respaldos' && (
        <RespaldosModule
          db={db}
          pendingOps={pendingOps}
          syncing={syncing}
          isOnline={isOnline}
          lastSync={lastSync}
          onSync={handleManualSync}
          onRestoreBackup={handleRestoreBackup}
          onNotify={notify}
        />
      )}
    </GestionShell>
  );
}
