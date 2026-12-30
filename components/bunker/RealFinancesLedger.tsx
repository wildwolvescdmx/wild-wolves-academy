'use client';

import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  PlusCircle, 
  ArrowUpRight, 
  ArrowDownRight, 
  Wallet, 
  Send, 
  Receipt, 
  Filter,
  CheckCircle2
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { VocalReportEngine } from '@/src/ai/vocal/reportVoiceEngine';

export interface LedgerEntry {
  id: string;
  type: 'income' | 'expense';
  category: string;
  method: 'efectivo' | 'spei' | 'tarjeta';
  amount_mxn: number;
  athlete_name?: string;
  notes?: string;
  created_at: string;
}

export default function RealFinancesLedger() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form
  const [type, setType] = useState<'income' | 'expense'>('income');
  const [category, setCategory] = useState('session_fee');
  const [method, setMethod] = useState<'efectivo' | 'spei' | 'tarjeta'>('efectivo');
  const [amount, setAmount] = useState<number>(50);
  const [athleteName, setAthleteName] = useState('');
  const [notes, setNotes] = useState('');

  const fetchEntries = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('finances_ledger')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setEntries(data as LedgerEntry[]);
      } else {
        // Fallback local persistence if offline
        const local = localStorage.getItem('ww_finances_ledger_clean');
        if (local) setEntries(JSON.parse(local));
      }
    } catch {
      const local = localStorage.getItem('ww_finances_ledger_clean');
      if (local) setEntries(JSON.parse(local));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry: Partial<LedgerEntry> = {
      type,
      category,
      method,
      amount_mxn: Number(amount) || 0,
      athlete_name: athleteName.trim() || undefined,
      notes: notes.trim() || undefined,
      created_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabase
        .from('finances_ledger')
        .insert([newEntry])
        .select()
        .single();

      if (!error && data) {
        setEntries(prev => [data as LedgerEntry, ...prev]);
      } else {
        const fallbackEntry = { ...newEntry, id: `local_${Date.now()}` } as LedgerEntry;
        setEntries(prev => [fallbackEntry, ...prev]);
        localStorage.setItem('ww_finances_ledger_clean', JSON.stringify([fallbackEntry, ...entries]));
      }

      setFeedback('✅ Registro financiero guardado exitosamente.');
      setShowModal(false);
      setAthleteName('');
      setNotes('');
      setTimeout(() => setFeedback(null), 3500);
    } catch {
      const fallbackEntry = { ...newEntry, id: `local_${Date.now()}` } as LedgerEntry;
      setEntries(prev => [fallbackEntry, ...prev]);
      setShowModal(false);
    }
  };

  // KPIs
  const todayStr = new Date().toISOString().split('T')[0];
  const dayIncome = entries
    .filter(e => e.type === 'income' && e.created_at.startsWith(todayStr))
    .reduce((acc, curr) => acc + curr.amount_mxn, 0);

  const monthIncome = entries
    .filter(e => e.type === 'income')
    .reduce((acc, curr) => acc + curr.amount_mxn, 0);

  const totalExpense = entries
    .filter(e => e.type === 'expense')
    .reduce((acc, curr) => acc + curr.amount_mxn, 0);

  const netBalance = monthIncome - totalExpense;

  return (
    <div className="space-y-4">
      {/* Real-time KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-3 bg-[#121215] border border-emerald-500/30 rounded-2xl">
          <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold block">Ingresos Hoy</span>
          <span className="text-xl font-black text-white font-mono">${dayIncome.toFixed(2)}</span>
          <span className="text-[9px] text-zinc-500 block">Duela Carmen Serdán</span>
        </div>
        <div className="p-3 bg-[#121215] border border-zinc-700 rounded-2xl">
          <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">Ingresos Mes</span>
          <span className="text-xl font-black text-white font-mono">${monthIncome.toFixed(2)}</span>
          <span className="text-[9px] text-zinc-500 block">Total Recaudado</span>
        </div>
        <div className="p-3 bg-[#121215] border border-rose-500/30 rounded-2xl">
          <span className="text-[10px] font-mono uppercase text-rose-400 font-bold block">Egresos</span>
          <span className="text-xl font-black text-rose-300 font-mono">${totalExpense.toFixed(2)}</span>
          <span className="text-[9px] text-zinc-500 block">Rentas y Material</span>
        </div>
        <div className="p-3 bg-[#121215] border border-[#d1fe17]/40 rounded-2xl">
          <span className="text-[10px] font-mono uppercase text-[#d1fe17] font-bold block">Balance Neto</span>
          <span className="text-xl font-black text-[#d1fe17] font-mono">${netBalance.toFixed(2)}</span>
          <span className="text-[9px] text-zinc-400 block">En Caja</span>
        </div>
      </div>

      {feedback && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Header & New Entry Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[#d1fe17]" />
          <h3 className="text-xs font-black uppercase text-white tracking-wider">Libro Contable de Ingresos y Egresos</h3>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 rounded-xl bg-[#d1fe17] text-black text-xs font-bold font-mono uppercase flex items-center gap-1 cursor-pointer active:scale-95 transition shadow-sm"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Registrar Movimiento</span>
        </button>
      </div>

      {/* Entries List */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl divide-y divide-zinc-800">
        {entries.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 text-xs font-mono">
            Libro contable iniciado en $0. Registra cuotas de $50 o abonos de atletas para comenzar el corte.
          </div>
        ) : (
          entries.map(e => (
            <div key={e.id} className="py-2.5 flex items-center justify-between text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                    e.type === 'income' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}>
                    {e.type === 'income' ? 'Ingreso' : 'Egreso'}
                  </span>
                  <span className="font-bold text-white truncate">{e.athlete_name || e.category}</span>
                </div>
                <div className="text-[10px] text-zinc-400 font-mono">
                  {e.method.toUpperCase()} • {e.created_at.split('T')[0]} {e.notes ? `• ${e.notes}` : ''}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`font-mono font-bold text-sm ${e.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {e.type === 'income' ? '+' : '-'}${e.amount_mxn.toFixed(2)}
                </span>
                {e.type === 'income' && e.athlete_name && (
                  <a
                    href={VocalReportEngine.createPaymentReceiptUrl({
                      athleteName: e.athlete_name,
                      concept: e.category === 'session_fee' ? 'Entrenamiento de Duela ($50 MXN)' : e.category,
                      amountMxn: e.amount_mxn,
                      method: e.method,
                      receiptDate: e.created_at.split('T')[0]
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30"
                    title="Enviar recibo oficial por WhatsApp"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Nueva Transacción */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-zinc-700 rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl animate-in zoom-in-95">
            <h4 className="text-sm font-black uppercase text-white font-mono">Registrar Movimiento Financiero</h4>
            <form onSubmit={handleCreateEntry} className="space-y-3 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Tipo de Movimiento</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('income')}
                    className={`py-2 rounded-xl font-bold font-mono ${type === 'income' ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-300'}`}
                  >
                    Ingreso (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('expense')}
                    className={`py-2 rounded-xl font-bold font-mono ${type === 'expense' ? 'bg-rose-500 text-white' : 'bg-zinc-800 text-zinc-300'}`}
                  >
                    Egreso (-)
                  </button>
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Concepto / Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                >
                  {type === 'income' ? (
                    <>
                      <option value="session_fee">Cuota Sesión ($50 MXN)</option>
                      <option value="abono">Abono / Paquete de Clases</option>
                      <option value="pro_club">Suscripción ALPHA LAB PRO (Club)</option>
                      <option value="pro_external">Suscripción PRO (Externo)</option>
                      <option value="otro_ingreso">Otro Ingreso</option>
                    </>
                  ) : (
                    <>
                      <option value="renta_cancha">Renta / Cuota Cancha Deportivo</option>
                      <option value="material">Balones y Material Deportivo</option>
                      <option value="botiquin">Botiquín y Primeros Auxilios</option>
                      <option value="operacion">Gastos Operativos</option>
                      <option value="otro_gasto">Otro Gasto</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Monto (MXN)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono text-base font-bold"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Método de Pago</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                >
                  <option value="efectivo">Efectivo en Cancha</option>
                  <option value="spei">Transferencia SPEI</option>
                  <option value="tarjeta">Tarjeta / Terminal</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Nombre del Atleta (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. Allan / Toya Fushiguro"
                  value={athleteName}
                  onChange={(e) => setAthleteName(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Notas Adicionales</label>
                <input
                  type="text"
                  placeholder="Ej. Clase martes matutino"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#d1fe17] text-black font-black uppercase font-mono shadow-md"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
