'use client';

import React, { useState, useEffect } from 'react';
import { 
  Dumbbell, 
  Plus, 
  Edit2, 
  Trash2, 
  CheckCircle2, 
  Sparkles,
  BookOpen,
  Filter
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { PHYSICAL_12_BENEFIT_CATALOG } from '@/src/data/physicalCatalog';
import { BASKETBALL_MANUAL_CATALOG } from '@/src/data/basketballManualCatalog';

export interface CustomExercise {
  id: string;
  world: 'basketball' | 'physical';
  category_code: string;
  name_es: string;
  name_en: string;
  steps_es: string[];
  common_mistake_es: string;
  fix_es: string;
  environment: string;
  min_tier: number;
  is_pro_only: boolean;
}

export default function ExerciseCatalogManager() {
  const [exercises, setExercises] = useState<CustomExercise[]>([]);
  const [activeWorld, setActiveWorld] = useState<'basketball' | 'physical'>('basketball');
  const [showAddModal, setShowAddModal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form
  const [nameEs, setNameEs] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [categoryCode, setCategoryCode] = useState('shooting');
  const [environment, setEnvironment] = useState('any');
  const [minTier, setMinTier] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [step1, setStep1] = useState('');
  const [step2, setStep2] = useState('');
  const [mistake, setMistake] = useState('');
  const [fix, setFix] = useState('');

  const loadExercises = async () => {
    try {
      const { data, error } = await supabase
        .from('custom_exercises_catalog')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        setExercises(data as CustomExercise[]);
      } else {
        // Fallback to loaded in-memory catalog
        const defaultList: CustomExercise[] = [
          ...BASKETBALL_MANUAL_CATALOG.map(b => ({
            id: b.id,
            world: 'basketball' as const,
            category_code: b.category,
            name_es: b.nameES,
            name_en: b.nameEN,
            steps_es: b.stepsES,
            common_mistake_es: b.commonErrorES,
            fix_es: b.fixES,
            environment: 'court',
            min_tier: 0,
            is_pro_only: false
          })),
          ...PHYSICAL_12_BENEFIT_CATALOG.map(p => ({
            id: p.id,
            world: 'physical' as const,
            category_code: p.categoryCode,
            name_es: p.nameES,
            name_en: p.nameEN,
            steps_es: p.stepsES,
            common_mistake_es: p.commonErrorES,
            fix_es: p.fixES,
            environment: p.environment,
            min_tier: p.minTier,
            is_pro_only: p.minTier > 2
          }))
        ];
        setExercises(defaultList);
      }
    } catch {
      // fallback
    }
  };

  useEffect(() => {
    loadExercises();
  }, []);

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const newEx: Partial<CustomExercise> = {
      world: activeWorld,
      category_code: categoryCode,
      name_es: nameEs.trim(),
      name_en: nameEn.trim() || nameEs.trim(),
      steps_es: [step1, step2].filter(Boolean),
      common_mistake_es: mistake.trim(),
      fix_es: fix.trim(),
      environment,
      min_tier: Number(minTier) || 0,
      is_pro_only: isPro
    };

    try {
      const { data, error } = await supabase
        .from('custom_exercises_catalog')
        .insert([newEx])
        .select()
        .single();

      if (!error && data) {
        setExercises(prev => [data as CustomExercise, ...prev]);
      } else {
        const localEntry = { ...newEx, id: `custom_${Date.now()}` } as CustomExercise;
        setExercises(prev => [localEntry, ...prev]);
      }

      setFeedback('✅ Ejercicio añadido al Catálogo Oficial de Wild Wolves.');
      setShowAddModal(false);
      setNameEs('');
      setNameEn('');
      setStep1('');
      setStep2('');
      setMistake('');
      setFix('');
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      setShowAddModal(false);
    }
  };

  const filtered = exercises.filter(e => e.world === activeWorld);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#d1fe17]" />
          <h3 className="text-xs font-black uppercase text-white tracking-wider">
            Catálogo Extensible de Ejercicios & Manual para Tontos
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="p-0.5 bg-zinc-900 border border-zinc-700 rounded-xl flex">
            <button
              onClick={() => setActiveWorld('basketball')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition ${
                activeWorld === 'basketball' ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              🏀 Baloncesto
            </button>
            <button
              onClick={() => setActiveWorld('physical')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition ${
                activeWorld === 'physical' ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              ⚡ Carga Física
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-3 py-1.5 rounded-xl bg-[#d1fe17] text-black text-xs font-bold font-mono uppercase flex items-center gap-1 active:scale-95 transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Ejercicio</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Grid of Exercises */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map(ex => (
          <div key={ex.id} className="p-3.5 bg-[#121215] border border-[#27272a] rounded-2xl space-y-2 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[9px] font-mono uppercase font-bold text-[#d1fe17] block">
                  {ex.category_code} • {ex.environment}
                </span>
                <h4 className="text-sm font-black text-white">{ex.name_es}</h4>
                <span className="text-[10px] text-zinc-400 font-mono italic block">{ex.name_en}</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                ex.is_pro_only ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
              }`}>
                {ex.is_pro_only ? 'PRO' : 'GRATIS'}
              </span>
            </div>

            {/* Steps (Manual para Tontos) */}
            <div className="p-2 bg-zinc-900/80 rounded-xl space-y-1 text-xs text-zinc-300 font-sans">
              <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase block">Instrucción Paso a Paso:</span>
              {ex.steps_es.map((s, idx) => (
                <div key={idx} className="flex items-start gap-1.5 text-[11px]">
                  <span className="text-[#d1fe17] font-bold font-mono">{idx + 1}.</span>
                  <span>{s}</span>
                </div>
              ))}
            </div>

            {/* Error and Fix */}
            {ex.common_mistake_es && (
              <div className="text-[11px] space-y-0.5">
                <span className="text-rose-400 block">⚠️ <strong>Error común:</strong> {ex.common_mistake_es}</span>
                <span className="text-emerald-400 block">🔧 <strong>Ajuste:</strong> {ex.fix_es}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal Agregar Ejercicio */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-zinc-700 rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h4 className="text-sm font-black uppercase text-white font-mono">
              Añadir Ejercicio al {activeWorld === 'basketball' ? 'Mundo Baloncesto' : 'Mundo Carga Física'}
            </h4>
            <form onSubmit={handleSaveExercise} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1">Nombre Técnico (Español)</label>
                  <input
                    type="text"
                    placeholder="Ej. Bote Pocket"
                    value={nameEs}
                    onChange={(e) => setNameEs(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Nombre Técnico (English)</label>
                  <input
                    type="text"
                    placeholder="Ej. Pocket Dribble"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1">Entorno</label>
                  <select
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                  >
                    <option value="court">Duela / Cancha</option>
                    <option value="home">En Casa</option>
                    <option value="calisthenics">Calistenia</option>
                    <option value="gym">Gimnasio</option>
                    <option value="any">Cualquiera</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Nivel / Tier (0–8)</label>
                  <input
                    type="number"
                    min="0"
                    max="8"
                    value={minTier}
                    onChange={(e) => setMinTier(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Paso 1 (Manual para Tontos)</label>
                <input
                  type="text"
                  placeholder="Ej. Flexiona rodillas al ancho de hombros con base baja"
                  value={step1}
                  onChange={(e) => setStep1(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                  required
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Paso 2 (Manual para Tontos)</label>
                <input
                  type="text"
                  placeholder="Ej. Empuja el balón hacia la cadera con la yema de los dedos"
                  value={step2}
                  onChange={(e) => setStep2(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Error Más Común</label>
                <input
                  type="text"
                  placeholder="Ej. Mirar hacia el suelo o golpear con la palma"
                  value={mistake}
                  onChange={(e) => setMistake(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Corrección / Ajuste Clave</label>
                <input
                  type="text"
                  placeholder="Ej. Vista al aro y muñequeo suave"
                  value={fix}
                  onChange={(e) => setFix(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="proOnly"
                  checked={isPro}
                  onChange={(e) => setIsPro(e.target.checked)}
                  className="rounded bg-zinc-800 border-zinc-700 text-[#d1fe17]"
                />
                <label htmlFor="proOnly" className="text-zinc-300 font-bold">
                  Exclusivo ALPHA LAB PRO (Niveles 3–8)
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#d1fe17] text-black font-black uppercase font-mono shadow-md"
                >
                  Guardar en Catálogo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
