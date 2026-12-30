'use client';

import React, { useState } from 'react';
import { 
  Calendar, 
  DollarSign, 
  MessageCircle, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Award, 
  Users, 
  Receipt, 
  Send, 
  ChevronRight, 
  Sparkles,
  HeartHandshake,
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import { courtVoice } from '../../utils/courtVoice';

interface FeeEntry {
  id: string;
  date: string;
  dayLabel: string;
  concept: string;
  amountMxn: number;
  status: 'pagado' | 'pendiente' | 'por_liquidar';
  receiptFolio?: string;
  paidAt?: string;
}

export default function PapaTutorPortal() {
  const athlete = {
    name: 'Atleta Registrado',
    jersey: 0,
    division: 'Juvenil',
    position: 'Base',
    guardianName: 'Padre / Tutor',
    venue: 'Deportivo Carmen Serdán',
  };

  // Cuota fija: $50 MXN por clase en Deportivo Carmen Serdán
  const CLASS_FEE_MXN = 50;

  // 1. CALENDARIO DE ASISTENCIA Y REGISTRO DE CUOTAS (Clean Slate)
  const [ledger, setLedger] = useState<FeeEntry[]>([]);

  // Cálculos contables
  const totalClasses = ledger.length;
  const paidClasses = ledger.filter(f => f.status === 'pagado').length;
  const pendingClasses = ledger.filter(f => f.status !== 'pagado');
  const totalPaidMxn = paidClasses * CLASS_FEE_MXN;
  const totalPendingMxn = pendingClasses.length * CLASS_FEE_MXN;
  const attendanceRate = Math.round((totalClasses / (totalClasses + 1)) * 100); // 90%+

  // 2. DISPARADOR WHATSAPP SEGURO 1-CLICK (https://wa.me/)
  const coachPhone = '5215548921109'; // Teléfono Coach Ricardo / Wild Wolves CDMX
  const whatsappMessage = `Hola Coach Ricardo, soy ${athlete.guardianName}, papá/tutor de ${athlete.name} (#${athlete.jersey} - ${athlete.division}) en Deportivo Carmen Serdán.\n\nEnvío confirmación de pago por $${totalPendingMxn} MXN correspondiente a las clases pendientes (${pendingClasses.map(p => p.dayLabel).join(', ')}).\n\nAdjunto comprobante digital de transferencia. ¡Muchas gracias!`;
  const whatsappUrl = `https://wa.me/${coachPhone}?text=${encodeURIComponent(whatsappMessage)}`;

  // Simular pago rápido de todas las pendientes
  const handleMarkAllPaid = () => {
    setLedger(prev => prev.map(entry => ({
      ...entry,
      status: 'pagado',
      receiptFolio: entry.receiptFolio || `WW-CS-2026-${entry.date.replace(/-/g, '').slice(4)}`,
      paidAt: 'Hoy',
    })));
    courtVoice.playMakeChime();
    courtVoice.speak('¡Cuotas liquidadas con éxito!');
  };

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* HEADER PORTAL PAPÁ / TUTOR */}
      <div className="p-3 bg-gradient-to-r from-sky-950/40 via-[#18181f] to-[#121215] border border-sky-500/40 rounded-2xl flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-400 flex items-center justify-center font-black">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xs font-black uppercase text-white tracking-tight flex items-center gap-1.5">
              Portal Papá / Tutor • Familia Lobos
            </h2>
            <p className="text-[10px] text-zinc-400 font-mono">
              Atleta: {athlete.name} • Sede Carmen Serdán
            </p>
          </div>
        </div>

        <span className="text-[8px] font-mono px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-bold border border-sky-500/30">
          TUTOR VERIFICADO
        </span>
      </div>

      {/* 1. RESUMEN DE ASISTENCIA Y BALANCE FINANCIERO */}
      <div className="grid grid-cols-2 gap-2">
        {/* Asistencia */}
        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-[9px] font-mono uppercase tracking-wider">Asistencia Mensual</span>
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-emerald-400 tabular-nums">
              {attendanceRate}%
            </span>
            <span className="text-[9px] font-mono text-zinc-400">{totalClasses} Clases</span>
          </div>
          <p className="text-[8px] font-mono text-zinc-500 mt-0.5">
            Excelente constancia en duela
          </p>
        </div>

        {/* Balance de Cuotas ($50 MXN / Clase) */}
        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-[9px] font-mono uppercase tracking-wider">Saldo Pendiente</span>
            <DollarSign className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-amber-400 tabular-nums">
              ${totalPendingMxn}
            </span>
            <span className="text-[9px] font-mono text-zinc-400">MXN</span>
          </div>
          <p className="text-[8px] font-mono text-zinc-500 mt-0.5">
            {pendingClasses.length} clases por liquidar ($50 c/u)
          </p>
        </div>
      </div>

      {/* 2. REPORTE SEMANAL CON IA (PROGRESS DIGEST CARD PARA PADRES) */}
      <div className="bg-gradient-to-br from-[#18181f] to-[#121215] border border-sky-500/30 rounded-2xl p-3.5 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Reporte Semanal IA para Tutores
            </h3>
          </div>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
            Semana 46
          </span>
        </div>

        <div className="space-y-2 text-[11px] text-zinc-300 leading-relaxed">
          <p>
            Estimado tutor <strong>{athlete.guardianName}</strong>:
          </p>
          <div className="p-2.5 bg-[#09090b] rounded-xl border border-[#27272a] space-y-1.5">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Disciplina & Asistencia:</strong> El atleta asiste puntualmente a las sesiones de la semana en Carmen Serdán, mostrando gran actitud y liderazgo.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Progreso Técnico:</strong> Su efectividad en tiros tras drible aumentó un 5%, alcanzando un eFG% de 52.8%.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Acondicionamiento Físico:</strong> Completó las 5 series de salto de cuerda HIIT con excelente resistencia y sin fatiga prematura.</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 text-[10px] text-zinc-400 font-mono">
            <span>Coach Ricardo • Entrenador Titular</span>
            <span className="text-emerald-400 font-bold">⭐ Desempeño: Sobresaliente</span>
          </div>
        </div>
      </div>

      {/* 3. LIBRO DE CUOTAS ($50 MXN / CLASE) CON STATUS BADGES */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Libro de Cuotas ($50 MXN / Clase)
            </h3>
          </div>
          <span className="text-[9px] font-mono text-zinc-400">Carmen Serdán</span>
        </div>

        {/* Tabla de registros */}
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5 scrollbar-none">
          {ledger.map((entry) => (
            <div
              key={entry.id}
              className="p-2 rounded-xl bg-[#09090b] border border-[#27272a] flex items-center justify-between gap-2 text-xs font-mono"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-white text-[11px]">{entry.dayLabel}</span>
                  <span className="text-[9px] text-zinc-400 font-normal truncate">• {entry.concept}</span>
                </div>
                <div className="text-[9px] text-zinc-500 mt-0.5">
                  {entry.status === 'pagado' ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      Folio: {entry.receiptFolio}
                    </span>
                  ) : (
                    <span className="text-amber-400">Pendiente de liquidación</span>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-xs font-black text-white block">
                  ${entry.amountMxn} MXN
                </span>
                <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded inline-block ${
                  entry.status === 'pagado'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                }`}>
                  {entry.status === 'pagado' ? 'PAGADO' : 'PENDIENTE'}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Totales y Liquidación */}
        <div className="mt-3 pt-2.5 border-t border-[#27272a] flex items-center justify-between text-xs font-mono">
          <span className="text-zinc-400">Total Liquidado este mes:</span>
          <span className="text-white font-black">${totalPaidMxn} MXN</span>
        </div>
      </div>

      {/* 4. DISPARADOR WHATSAPP SEGURO 1-CLICK */}
      <div className="bg-[#121215] border border-emerald-500/30 rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Confirmación Directa con el Coach
            </h3>
          </div>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
            WhatsApp 1-Click
          </span>
        </div>

        <p className="text-[10px] text-zinc-300 leading-relaxed mb-3">
          Envía el comprobante de pago o avisa faltas directamente al Coach Ricardo mediante un mensaje prellenado seguro:
        </p>

        <div className="flex items-center gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs font-mono flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition active:scale-95"
          >
            <MessageCircle className="w-4 h-4 fill-white text-emerald-600" />
            <span>Enviar WhatsApp al Coach</span>
          </a>

          {totalPendingMxn > 0 && (
            <button
              onClick={handleMarkAllPaid}
              type="button"
              className="px-3 py-2.5 rounded-xl bg-[#1e1e24] hover:bg-zinc-800 text-zinc-300 hover:text-white border border-[#27272a] text-xs font-mono font-bold transition whitespace-nowrap"
              title="Marcar como pagado en la app"
            >
              Liquidar Todo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
