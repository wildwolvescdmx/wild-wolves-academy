'use client';

import React, { useState, useEffect } from 'react';
import { 
  Globe, 
  UserCheck, 
  Send, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2, 
  ExternalLink,
  Users
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { VocalReportEngine } from '@/src/ai/vocal/reportVoiceEngine';

export interface ExternalLead {
  id: string;
  full_name: string;
  phone?: string;
  email?: string;
  referred_by_code?: string;
  source: string;
  trial_ai_uses_left: number;
  plan_tier: string;
  status: string;
  created_at: string;
}

export default function ExternalLeadsInbox() {
  const [leads, setLeads] = useState<ExternalLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('external_leads')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setLeads(data as ExternalLead[]);
      } else {
        // Fallback local memory
        const local = localStorage.getItem('ww_external_leads');
        if (local) setLeads(JSON.parse(local));
      }
    } catch {
      const local = localStorage.getItem('ww_external_leads');
      if (local) setLeads(JSON.parse(local));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleActivatePro = async (leadId: string) => {
    try {
      await supabase
        .from('external_leads')
        .update({ plan_tier: 'pro', trial_ai_uses_left: 9999, status: 'converted' })
        .eq('id', leadId);

      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, plan_tier: 'pro', status: 'converted' } : l));
      setFeedback('✅ Plan ALPHA LAB PRO activado para el usuario externo.');
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      // fallback
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-sky-400" />
          <h3 className="text-xs font-black uppercase text-white tracking-wider">
            Bandeja de Prospectos & Usuarios Externos (Lane Público)
          </h3>
        </div>
        <span className="text-[10px] font-mono text-zinc-400">
          Aislados del Roster Privado del Club
        </span>
      </div>

      {feedback && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl divide-y divide-zinc-800">
        {leads.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 text-xs font-mono">
            Cero usuarios externos registrados actualmente. Los atletas que se registren vía enlaces referidos (?ref=atleta) aparecerán aquí de forma automática.
          </div>
        ) : (
          leads.map(lead => (
            <div key={lead.id} className="py-3 flex items-center justify-between gap-3 text-xs flex-wrap sm:flex-nowrap">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm truncate">{lead.full_name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase ${
                    lead.plan_tier === 'pro' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/40' : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    {lead.plan_tier === 'pro' ? 'ALPHA PRO' : 'TRIAL IA (5 USOS)'}
                  </span>
                </div>
                <div className="text-[10px] text-zinc-400 font-mono">
                  {lead.email || lead.phone || 'Sin contacto directo'} • Ref: {lead.referred_by_code || 'Directo'} • Registrado: {lead.created_at.split('T')[0]}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {lead.plan_tier !== 'pro' && (
                  <button
                    onClick={() => handleActivatePro(lead.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold font-mono text-[10px] uppercase flex items-center gap-1 active:scale-95 transition"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>Activar PRO</span>
                  </button>
                )}

                <a
                  href={VocalReportEngine.createCoachContactInquiryUrl(lead.full_name, lead.referred_by_code)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold font-mono text-[10px] uppercase flex items-center gap-1 active:scale-95 transition"
                >
                  <Send className="w-3 h-3 text-emerald-300" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
