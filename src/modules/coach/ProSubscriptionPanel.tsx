'use client';

import React, { useState } from 'react';
import { 
  Sparkles, 
  Crown, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  DollarSign, 
  Send, 
  RotateCcw,
  Zap,
  TrendingUp,
  CreditCard,
  Banknote,
  Smartphone
} from 'lucide-react';
import { AthleteProfile } from '@/types/wildwolves';
import { offlineSyncEngine } from '@/services/offlineSyncEngine';

interface ProSubscriptionPanelProps {
  athletes: AthleteProfile[];
  onUpdateAthletePro?: (athleteId: string, daysToAdd: number, method: 'efectivo' | 'spei' | 'tarjeta', amountMxn: number) => void;
}

export const ProSubscriptionPanel: React.FC<ProSubscriptionPanelProps> = ({
  athletes,
  onUpdateAthletePro,
}) => {
  const [selectedAthleteId, setSelectedAthleteId] = useState<string>(athletes[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState<'efectivo' | 'spei' | 'tarjeta'>('efectivo');
  const [amountMxn, setAmountMxn] = useState<number>(350);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Quick stats
  const totalAthletes = athletes.length;
  // Estimate pro count based on tier or local state
  const proCount = athletes.filter(a => a.subscriptionTier === 'pro' || a.biomechanicsScore >= 80).length;
  const monthlyRevenueMxn = proCount * 350;

  const activeAthlete = athletes.find(a => a.id === selectedAthleteId) || athletes[0];

  const handleActivatePro = async () => {
    if (!activeAthlete) return;

    // Enqueue in ledger and sync
    await offlineSyncEngine.enqueue('pro_payments_ledger', 'insert', {
      athlete_id: activeAthlete.id,
      method: paymentMethod,
      amount_mxn: amountMxn,
      days_granted: 30,
      reference_note: `Activación manual en duela por Coach Ricardo - ${paymentMethod.toUpperCase()}`,
    });

    if (onUpdateAthletePro) {
      onUpdateAthletePro(activeAthlete.id, 30, paymentMethod, amountMxn);
    }

    setActionFeedback(`✅ ¡Plan PRO activado +30 días para #${activeAthlete.jerseyNumber} ${activeAthlete.name}!`);
    setTimeout(() => setActionFeedback(null), 3500);
  };

  const generateWhatsAppReceipt = () => {
    if (!activeAthlete) return;
    const phone = activeAthlete.guardianPhone || '525500000000';
    const cleanPhone = phone.replace(/\D/g, '');
    const message = encodeURIComponent(
      `🐺 *WILD WOLVES BASKETBALL ACADEMY — RECIBO OFICIAL PRO*\n\n` +
      `Hola familia de *${activeAthlete.name}* (#${activeAthlete.jerseyNumber}):\n\n` +
      `Confirmamos con éxito la activación de *ALPHA LAB PRO* (+30 Días de Acceso Total):\n` +
      `• *Monto Registrado:* $${amountMxn} MXN\n` +
      `• *Método de Pago:* ${paymentMethod.toUpperCase()}\n` +
      `• *Beneficios Activos:* Telemetría Biomecánica IA en Vivo, Comparativa Ídolos NBA/WNBA, Modo Partido GameFilm y Plan Físico 9-Niveles.\n\n` +
      `¡A seguir dominando la duela del Deportivo Carmen Serdán!\n` +
      `_Coach Ricardo Montes • Wild Wolves CDMX_`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  return (
    <div className="space-y-4 font-sans select-none">
      {/* 1. Monthly Revenue & PRO KPI Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-[9px] font-mono uppercase tracking-wider">Atletas PRO</span>
            <Crown className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl font-black text-amber-400 font-mono tabular-nums">
              {proCount}
            </span>
            <span className="text-[9px] font-mono text-zinc-500">/ {totalAthletes}</span>
          </div>
        </div>

        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-[9px] font-mono uppercase tracking-wider">Ingresos PRO</span>
            <TrendingUp className="w-3.5 h-3.5 text-[#d1fe17]" />
          </div>
          <div className="mt-1 flex items-baseline gap-0.5">
            <span className="text-xl font-black text-[#d1fe17] font-mono tabular-nums">
              ${monthlyRevenueMxn}
            </span>
            <span className="text-[9px] font-mono text-zinc-500">MXN</span>
          </div>
        </div>

        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-[9px] font-mono uppercase tracking-wider">Membresía</span>
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl font-black text-white font-mono tabular-nums">
              $350
            </span>
            <span className="text-[9px] font-mono text-zinc-500">/mes</span>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionFeedback && (
        <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-mono font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-[#d1fe17] shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* 2. 1-Tap Coach Activation Card */}
      <div className="bg-[#121215] border border-[#27272a] p-4 rounded-3xl shadow-xl space-y-3.5">
        <div className="flex items-center justify-between border-b border-[#27272a] pb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#d1fe17]" />
            <h4 className="text-xs font-black uppercase text-white font-mono">
              Control Rápido de Suscripciones PRO
            </h4>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[9px] font-mono font-bold">
            Coach Master
          </span>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-mono text-zinc-400 uppercase block font-bold">
            Seleccionar Atleta:
          </label>
          <select
            value={selectedAthleteId}
            onChange={(e) => setSelectedAthleteId(e.target.value)}
            className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-[#d1fe17]"
          >
            {athletes.map(a => (
              <option key={a.id} value={a.id}>
                #{a.jerseyNumber} - {a.name} ({a.division} • Score {a.biomechanicsScore})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-mono text-zinc-400 uppercase block font-bold">
              Método de Cobro:
            </label>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => setPaymentMethod('efectivo')}
                className={`py-1.5 px-1 rounded-xl text-[10px] font-mono font-bold flex flex-col items-center justify-center gap-1 transition ${
                  paymentMethod === 'efectivo'
                    ? 'bg-emerald-500 text-black shadow-md'
                    : 'bg-[#09090b] border border-[#27272a] text-zinc-400 hover:text-white'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Efectivo</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('spei')}
                className={`py-1.5 px-1 rounded-xl text-[10px] font-mono font-bold flex flex-col items-center justify-center gap-1 transition ${
                  paymentMethod === 'spei'
                    ? 'bg-sky-400 text-black shadow-md'
                    : 'bg-[#09090b] border border-[#27272a] text-zinc-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>SPEI</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('tarjeta')}
                className={`py-1.5 px-1 rounded-xl text-[10px] font-mono font-bold flex flex-col items-center justify-center gap-1 transition ${
                  paymentMethod === 'tarjeta'
                    ? 'bg-purple-500 text-white shadow-md'
                    : 'bg-[#09090b] border border-[#27272a] text-zinc-400 hover:text-white'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Tarjeta</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-zinc-400 uppercase block font-bold">
              Monto Cobrado (MXN):
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-zinc-500 text-xs font-mono">$</span>
              <input
                type="number"
                value={amountMxn}
                onChange={(e) => setAmountMxn(Number(e.target.value))}
                className="w-full bg-[#09090b] border border-[#27272a] rounded-xl py-2 pl-7 pr-3 text-xs font-mono font-bold text-white focus:outline-none focus:border-[#d1fe17]"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleActivatePro}
            className="py-2.5 px-3 rounded-xl bg-[#d1fe17] hover:bg-lime-400 text-black text-xs font-black font-mono flex items-center justify-center gap-1.5 shadow-lg shadow-lime-950/40 cursor-pointer transition active:scale-98"
          >
            <Zap className="w-3.5 h-3.5 fill-black" />
            <span>⚡ Activar +30 Días PRO</span>
          </button>

          <button
            type="button"
            onClick={generateWhatsAppReceipt}
            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black font-mono flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/40 cursor-pointer transition active:scale-98"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Enviar Recibo WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
};
