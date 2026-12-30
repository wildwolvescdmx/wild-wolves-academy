'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CloudUpload,
  DatabaseBackup,
  Download,
  FileJson,
  FileSpreadsheet,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { TABLE_LABELS, TABLE_ORDER } from '@/lib/gestion/constants';
import {
  downloadJsonBackup,
  exportFullExcel,
  exportTableToCsv,
  parseAndValidateBackup,
  type BackupValidationResult,
} from '@/lib/gestion/export';
import { getTodayLocal } from '@/lib/gestion/calculations';
import type {
  GestionDatabase,
  GestionTableName,
  PendingSyncOp,
} from '@/lib/gestion/types';
import { GlassCard, Modal, btnOrange, btnPrimary, btnSecondary } from './ui';

interface RespaldosModuleProps {
  db: GestionDatabase;
  pendingOps: PendingSyncOp[];
  syncing: boolean;
  isOnline: boolean;
  lastSync: string | null;
  onSync: () => void;
  onRestoreBackup: (data: GestionDatabase) => Promise<void>;
  onNotify: (type: 'success' | 'warning' | 'error', message: string) => void;
}

export function RespaldosModule({
  db,
  pendingOps,
  syncing,
  isOnline,
  lastSync,
  onSync,
  onRestoreBackup,
  onNotify,
}: RespaldosModuleProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<BackupValidationResult | null>(null);
  const [restoring, setRestoring] = useState(false);

  const handleDownloadJson = () => {
    const filename = downloadJsonBackup(db);
    onNotify('success', `Respaldo completo descargado: ${filename}`);
  };

  const handleExportExcel = () => {
    const filename = exportFullExcel(db, 'mes', getTodayLocal(), 'all');
    onNotify('success', `Libro Excel descargado: ${filename}`);
  };

  const handleCsv = (table: GestionTableName) => {
    const rows = db[table] as unknown as Record<string, unknown>[];
    const filename = exportTableToCsv(table, rows);
    onNotify('success', `CSV descargado: ${filename}`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const validation = parseAndValidateBackup(content);
      if (!validation.valid) {
        onNotify('error', validation.error || 'Archivo de respaldo inválido.');
      } else {
        setPendingRestore(validation);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmRestore = async () => {
    if (!pendingRestore?.data) return;
    setRestoring(true);
    try {
      await onRestoreBackup(pendingRestore.data);
      setPendingRestore(null);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-5">
      <GlassCard className="p-4 sm:p-5">
        <h1 className="text-xl font-black text-white flex items-center gap-2">
          <DatabaseBackup className="h-5 w-5 text-[#00D8FF]" />
          Centro de Respaldos y Exportación
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          Tus datos siempre te pertenecen. Descarga copias completas en <code>.json</code>, libros
          de Excel (<code>.xlsx</code>) o tablas individuales en <code>.csv</code> en cualquier momento.
        </p>
      </GlassCard>

      {/* Main Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="p-5 flex flex-col justify-between gap-4 border-[#00D8FF]/35">
          <div>
            <FileJson className="h-8 w-8 text-[#00D8FF]" />
            <h2 className="mt-3 text-base font-black text-white">Respaldo Completo (.json)</h2>
            <p className="mt-1 text-xs text-slate-300">
              Descarga las 6 tablas en un solo archivo: sedes, categorías, alumnos, asistencias,
              productos_tienda y movimientos_finanzas.
            </p>
          </div>
          <button type="button" onClick={handleDownloadJson} className={`${btnPrimary} w-full`}>
            <Download className="h-4 w-4" />
            Crear Respaldo (.json)
          </button>
        </GlassCard>

        <GlassCard className="p-5 flex flex-col justify-between gap-4 border-[#E6007E]/35">
          <div>
            <Upload className="h-8 w-8 text-[#E6007E]" />
            <h2 className="mt-3 text-base font-black text-white">Restaurar Respaldo (.json)</h2>
            <p className="mt-1 text-xs text-slate-300">
              Sube un archivo previo con confirmación de seguridad. Usa <code>upsert</code> para no
              romper relaciones entre tablas.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`${btnSecondary} w-full border-[#E6007E]/60 hover:bg-[#E6007E]/20`}
          >
            <Upload className="h-4 w-4 text-[#E6007E]" />
            Seleccionar archivo .json
          </button>
        </GlassCard>

        <GlassCard className="p-5 flex flex-col justify-between gap-4 border-[#FF6B00]/35">
          <div>
            <FileSpreadsheet className="h-8 w-8 text-[#FF6B00]" />
            <h2 className="mt-3 text-base font-black text-white">Exportar a Excel (.xlsx)</h2>
            <p className="mt-1 text-xs text-slate-300">
              Libro con 5 pestañas listas: <strong>Alumnos</strong>, <strong>Asistencias</strong>,{' '}
              <strong>Tienda</strong>, <strong>Finanzas</strong> y <strong>Resumen_Informe</strong>.
            </p>
          </div>
          <button type="button" onClick={handleExportExcel} className={`${btnOrange} w-full`}>
            <FileSpreadsheet className="h-4 w-4" />
            Descargar Excel (.xlsx)
          </button>
        </GlassCard>
      </div>

      {/* Individual CSVs & Current Counts */}
      <GlassCard className="p-4 sm:p-5">
        <h2 className="text-sm font-black uppercase tracking-wider text-white mb-3">
          Tablas individuales (.csv) y conteo actual
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TABLE_ORDER.map((table) => (
            <div
              key={table}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#0B0F19]/80 px-3.5 py-3"
            >
              <div>
                <p className="text-sm font-black text-white">{TABLE_LABELS[table]}</p>
                <p className="text-xs text-slate-400">
                  <code>{table}</code> · {db[table].length} registro(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCsv(table)}
                className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-black text-white hover:bg-white/15 min-h-[38px]"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Offline Queue & Sync Status */}
      <GlassCard className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white">
              Estado Offline y Sincronización con Supabase
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Conexión: <strong>{isOnline ? 'En línea' : 'Sin internet'}</strong> · Pendientes en{' '}
              <code>localStorage</code>: <strong>{pendingOps.length}</strong>
              {lastSync && ` · Última sincronización: ${new Date(lastSync).toLocaleString('es-MX')}`}
            </p>
          </div>
          <button type="button" onClick={onSync} disabled={syncing} className={btnPrimary}>
            {syncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CloudUpload className="h-4 w-4" />
            )}
            Sincronizar ahora
          </button>
        </div>

        {pendingOps.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            No hay cambios pendientes de subir. Todo está respaldado localmente y sincronizado.
          </div>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {pendingOps.map((op) => (
              <div
                key={op.opId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/45 bg-amber-500/10 px-3 py-2 text-xs"
              >
                <span className="font-bold text-amber-100">
                  {op.action === 'upsert' ? 'Guardar' : 'Eliminar'} en <code>{op.table}</code>
                </span>
                <span className="text-amber-200">
                  {op.lastError ? `Aviso: ${op.lastError}` : 'En espera de conexión'}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Restore Confirmation Modal */}
      <Modal
        open={Boolean(pendingRestore)}
        title="Confirmar restauración de respaldo (.json)"
        subtitle="Esta acción aplicará upsert sobre las 6 tablas sin borrar registros con otros IDs."
        onClose={() => !restoring && setPendingRestore(null)}
        maxWidth="max-w-lg"
      >
        {pendingRestore?.counts && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/60 bg-amber-500/15 p-3 text-xs text-amber-100">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                Se restaurarán los registros mostrados abajo usando <strong>upsert</strong>.
                {pendingRestore.exportedAt &&
                  ` Respaldo generado el ${new Date(pendingRestore.exportedAt).toLocaleString('es-MX')}.`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {TABLE_ORDER.map((t) => (
                <div
                  key={t}
                  className="flex justify-between rounded-xl border border-white/15 bg-[#111827] px-3 py-2"
                >
                  <span className="text-slate-300">{TABLE_LABELS[t]}</span>
                  <span className="font-black text-white">{pendingRestore.counts?.[t] ?? 0}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={restoring}
                onClick={() => setPendingRestore(null)}
                className={btnSecondary}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={confirmRestore}
                className={btnOrange}
              >
                {restoring ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {restoring ? 'Restaurando…' : 'Confirmar y restaurar'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
