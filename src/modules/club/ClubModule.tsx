'use client';

import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  UserPlus, 
  CheckCircle2, 
  X, 
  Calendar, 
  Flame, 
  Target, 
  Activity, 
  Trophy, 
  ChevronRight,
  ShieldAlert,
  Dumbbell
} from 'lucide-react';
import { 
  AttendanceRecord, 
  Division, 
  DominantHand, 
  PlayerProfile, 
  Position,
  AthleteProfile
} from '../../types/wildwolves';
import { computeWildWolvesBrainUpdate } from '../../ai/wildWolvesBrain';

interface ClubModuleProps {
  players: PlayerProfile[];
  activeDivision: Division | 'Todas';
  onAddPlayer: (player: Omit<PlayerProfile, 'id'>) => void;
  onSaveAttendance: (record: Omit<AttendanceRecord, 'id'>) => void;
  onLaunchShootingSession?: () => void;
  onLaunchAttendance?: () => void;
}

export default function ClubModule({
  players,
  activeDivision,
  onAddPlayer,
  onSaveAttendance,
  onLaunchShootingSession
}: ClubModuleProps) {
  // Pestaña Interna: Roster vs Pase de Lista
  const [activeSubTab, setActiveSubTab] = useState<'roster' | 'asistencia'>('roster');

  // Búsqueda y Filtro de Jugadores
  const [searchQuery, setSearchQuery] = useState('');

  // Modal Detalle de Jugador
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerProfile | null>(null);

  // Modal Nuevo Jugador
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newPlayerForm, setNewPlayerForm] = useState({
    name: '',
    jerseyNumber: 1,
    division: 'Juvenil' as Division,
    position: 'Base' as Position,
    heightCm: 180,
    weightKg: 75,
    dominantHand: 'Derecha' as DominantHand,
  });

  // Pase de Lista Estado
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceDivision, setAttendanceDivision] = useState<Division>(activeDivision === 'Todas' ? 'Juvenil' : activeDivision);
  const [presentMap, setPresentMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    players.forEach(p => { init[p.id] = true; });
    return init;
  });
  const [attendanceSavedNotice, setAttendanceSavedNotice] = useState(false);

  // Filtrado de Jugadores
  const filteredPlayers = players.filter(p => {
    const matchesDiv = activeDivision === 'Todas' || p.division === activeDivision;
    const matchesQuery = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.jerseyNumber.toString().includes(searchQuery) ||
      p.position.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDiv && matchesQuery;
  });

  // Jugadores para pase de lista según división seleccionada
  const attendanceRoster = players.filter(p => p.division === attendanceDivision);

  // Toggle de Asistencia 1-Tap
  const toggleAttendance = (id: string) => {
    setPresentMap(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Guardar Pase de Lista en Almacén Local
  const handleSaveAttendance = () => {
    const presentIds = Object.keys(presentMap).filter(id => presentMap[id]);
    onSaveAttendance({
      date: attendanceDate,
      division: attendanceDivision,
      presentPlayerIds: presentIds,
      notes: `Pase de lista registrado en duela del Deportivo Carmen Serdán. Asistieron ${presentIds.length} atletas.`
    });

    setAttendanceSavedNotice(true);
    setTimeout(() => setAttendanceSavedNotice(false), 2000);
  };

  // Guardar Nuevo Jugador
  const handleCreatePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerForm.name.trim()) return;

    onAddPlayer({
      name: newPlayerForm.name.trim(),
      jerseyNumber: Number(newPlayerForm.jerseyNumber),
      division: newPlayerForm.division,
      position: newPlayerForm.position,
      heightCm: Number(newPlayerForm.heightCm),
      weightKg: Number(newPlayerForm.weightKg),
      dominantHand: newPlayerForm.dominantHand,
      careerStats: {
        fgPct: 45.0,
        efgPct: 48.0,
        threePtPct: 33.3,
        ppg: 12.0,
        rpg: 4.5,
        apg: 2.8,
        totalShotsMade: 45,
        totalShotsAttempted: 100
      },
      biomechanicsScore: 88,
      status: 'active'
    });

    setIsAddModalOpen(false);
    setNewPlayerForm({
      name: '',
      jerseyNumber: Math.floor(Math.random() * 40) + 1,
      division: 'Juvenil',
      position: 'Base',
      heightCm: 180,
      weightKg: 75,
      dominantHand: 'Derecha'
    });
  };

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* 1. SELECTOR ROSTER VS PASE DE LISTA */}
      <div className="bg-[#121215] border border-[#27272a] p-1.5 rounded-2xl flex items-center gap-1">
        <button
          onClick={() => setActiveSubTab('roster')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 min-h-[44px] ${
            activeSubTab === 'roster'
              ? 'bg-[#d1fe17] text-black shadow-[0_0_12px_rgba(209,254,23,0.3)]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Plantilla de Jugadores</span>
        </button>

        <button
          onClick={() => setActiveSubTab('asistencia')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 min-h-[44px] ${
            activeSubTab === 'asistencia'
              ? 'bg-[#d1fe17] text-black shadow-[0_0_12px_rgba(209,254,23,0.3)]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Pase de Lista Rápido</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* SUB-VISTA 1: ROSTER DE JUGADORES */}
      {/* ======================================================== */}
      {activeSubTab === 'roster' && (
        <div className="space-y-3">
          {/* BARRA DE BÚSQUEDA Y BOTÓN AGREGAR */}
          <div className="flex items-center gap-2">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, número o posición..."
                className="w-full bg-[#121215] border border-[#27272a] rounded-xl pl-10 pr-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#d1fe17] transition min-h-[44px]"
              />
            </div>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-[#d1fe17] hover:bg-[#bcf00e] text-black font-extrabold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition shadow-[0_0_15px_rgba(209,254,23,0.3)] min-h-[44px]"
            >
              <UserPlus className="w-4 h-4" />
              <span className="hidden sm:inline">Nuevo Jugador</span>
            </button>
          </div>

          {/* LISTA DE TARJETAS BENTO DE JUGADORES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredPlayers.map((player) => (
              <div
                key={player.id}
                onClick={() => setSelectedPlayer(player)}
                className="bg-[#121215] hover:bg-[#18181d] border border-[#27272a] hover:border-[#d1fe17]/40 rounded-2xl p-4 transition-all cursor-pointer shadow-lg group relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#1c1c22] border border-[#27272a] flex items-center justify-center text-[#d1fe17] font-black font-mono text-base shadow-inner">
                      #{player.jerseyNumber}
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white group-hover:text-[#d1fe17] transition">
                        {player.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#27272a] text-zinc-300">
                          {player.position}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {player.division}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Badge Biomecánico */}
                  <div className="text-right">
                    <span className="text-[9px] font-mono text-zinc-500 uppercase block">Bio Score</span>
                    <span className="text-xs font-mono font-bold text-[#d1fe17] tabular-nums">
                      {player.biomechanicsScore} PTS
                    </span>
                  </div>
                </div>

                {/* Métricas Resumidas del Jugador */}
                <div className="grid grid-cols-4 gap-1.5 mt-3 pt-3 border-t border-[#27272a] text-center text-xs font-mono">
                  <div className="bg-[#09090b] p-1.5 rounded-lg">
                    <span className="text-[9px] text-zinc-500 block">TC %</span>
                    <span className="font-extrabold text-[#d1fe17] tabular-nums">{player.careerStats.fgPct}%</span>
                  </div>
                  <div className="bg-[#09090b] p-1.5 rounded-lg">
                    <span className="text-[9px] text-zinc-500 block">3P %</span>
                    <span className="font-extrabold text-white tabular-nums">{player.careerStats.threePtPct}%</span>
                  </div>
                  <div className="bg-[#09090b] p-1.5 rounded-lg">
                    <span className="text-[9px] text-zinc-500 block">PPG</span>
                    <span className="font-extrabold text-white tabular-nums">{player.careerStats.ppg}</span>
                  </div>
                  <div className="bg-[#09090b] p-1.5 rounded-lg">
                    <span className="text-[9px] text-zinc-500 block">APG</span>
                    <span className="font-extrabold text-white tabular-nums">{player.careerStats.apg}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUB-VISTA 2: PASE DE LISTA RÁPIDO COURT-SIDE */}
      {/* ======================================================== */}
      {activeSubTab === 'asistencia' && (
        <div className="space-y-4">
          <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-4 shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-[#27272a]">
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#d1fe17]" />
                  Control de Asistencia en Duela
                </h4>
                <p className="text-[10px] text-zinc-400 font-mono">
                  Toca a cada jugador para marcar presente o falta en 1-tap
                </p>
              </div>

              {/* Selector de División y Fecha */}
              <div className="flex items-center gap-2">
                <select
                  value={attendanceDivision}
                  onChange={(e) => setAttendanceDivision(e.target.value as Division)}
                  className="bg-[#09090b] border border-[#27272a] rounded-xl px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  <option value="Juvenil">División Juvenil</option>
                  <option value="Varonil">División Varonil</option>
                  <option value="Femenil">División Femenil</option>
                </select>

                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="bg-[#09090b] border border-[#27272a] rounded-xl px-2.5 py-1.5 text-xs text-white font-mono"
                />
              </div>
            </div>

            {/* Aviso de Guardado */}
            {attendanceSavedNotice && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>¡Pase de lista guardado exitosamente en el dispositivo!</span>
              </div>
            )}

            {/* Lista Táctil de Jugadores */}
            <div className="space-y-2">
              {attendanceRoster.map((player) => {
                const isPresent = !!presentMap[player.id];

                return (
                  <div
                    key={player.id}
                    onClick={() => toggleAttendance(player.id)}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer min-h-[48px] ${
                      isPresent
                        ? 'bg-[#d1fe17]/10 border-[#d1fe17]/50 shadow-[0_0_15px_rgba(209,254,23,0.15)]'
                        : 'bg-[#18181b]/50 border-[#27272a] opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-8 h-8 rounded-xl font-mono font-black text-xs flex items-center justify-center ${
                        isPresent ? 'bg-[#d1fe17] text-black' : 'bg-[#27272a] text-zinc-500'
                      }`}>
                        #{player.jerseyNumber}
                      </span>
                      <div>
                        <span className={`text-xs font-bold block ${isPresent ? 'text-white' : 'text-zinc-400'}`}>
                          {player.name}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {player.position} • {player.heightCm} cm
                        </span>
                      </div>
                    </div>

                    <div className={`px-3 py-1 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 ${
                      isPresent 
                        ? 'bg-[#d1fe17] text-black' 
                        : 'bg-[#27272a] text-zinc-400'
                    }`}>
                      {isPresent ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>PRESENTE</span>
                        </>
                      ) : (
                        <span>FALTA</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Botón Guardar Lista */}
            <button
              onClick={handleSaveAttendance}
              className="w-full bg-[#d1fe17] hover:bg-[#bcf00e] text-black font-black py-3 rounded-2xl flex items-center justify-center gap-2 transition text-sm shadow-[0_0_20px_rgba(209,254,23,0.3)] min-h-[48px] mt-3"
            >
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
              <span>Confirmar y Guardar Asistencia</span>
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL DETALLE DE JUGADOR */}
      {/* ======================================================== */}
      {selectedPlayer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-6 max-w-md w-full space-y-4 relative shadow-2xl">
            <button
              onClick={() => setSelectedPlayer(null)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#1c1c22] text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Cabecera del Jugador */}
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[#1c1c22] border-2 border-[#d1fe17] flex items-center justify-center text-[#d1fe17] font-black font-mono text-xl shadow-[0_0_20px_rgba(209,254,23,0.3)]">
                #{selectedPlayer.jerseyNumber}
              </div>
              <div>
                <span className="text-[10px] font-mono text-[#d1fe17] uppercase font-bold tracking-wider">
                  División {selectedPlayer.division}
                </span>
                <h3 className="text-lg font-black text-white">
                  {selectedPlayer.name}
                </h3>
                <span className="text-xs text-zinc-400 font-mono">
                  {selectedPlayer.position} • Mano {selectedPlayer.dominantHand}
                </span>
              </div>
            </div>

            {/* Perfil Físico */}
            <div className="grid grid-cols-3 gap-2 bg-[#09090b] p-3 rounded-2xl text-center font-mono text-xs border border-[#27272a]">
              <div>
                <span className="text-[9px] text-zinc-500 block uppercase">Estatura</span>
                <span className="font-bold text-white text-sm">{selectedPlayer.heightCm} cm</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-500 block uppercase">Peso</span>
                <span className="font-bold text-white text-sm">{selectedPlayer.weightKg} kg</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-500 block uppercase">Bio Score</span>
                <span className="font-extrabold text-[#d1fe17] text-sm">{selectedPlayer.biomechanicsScore}</span>
              </div>
            </div>

            {/* Eficiencia de Tiro de Carrera */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block font-bold">
                Métricas de Tiro Oficiales (Carrera)
              </span>
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="bg-[#18181d] p-2.5 rounded-xl border border-[#27272a]">
                  <span className="text-[9px] text-zinc-500 block">TC % (FG)</span>
                  <span className="font-black text-[#d1fe17] text-base tabular-nums">
                    {selectedPlayer.careerStats.fgPct}%
                  </span>
                </div>
                <div className="bg-[#18181d] p-2.5 rounded-xl border border-[#27272a]">
                  <span className="text-[9px] text-zinc-500 block">eFG %</span>
                  <span className="font-black text-white text-base tabular-nums">
                    {selectedPlayer.careerStats.efgPct}%
                  </span>
                </div>
                <div className="bg-[#18181d] p-2.5 rounded-xl border border-[#27272a]">
                  <span className="text-[9px] text-zinc-500 block">3P %</span>
                  <span className="font-black text-white text-base tabular-nums">
                    {selectedPlayer.careerStats.threePtPct}%
                  </span>
                </div>
              </div>

              <div className="text-[11px] font-mono text-zinc-400 text-center bg-[#09090b] py-1.5 rounded-xl">
                Tiros Anotados: <strong className="text-white">{selectedPlayer.careerStats.totalShotsMade}</strong> / Intentos: <strong className="text-white">{selectedPlayer.careerStats.totalShotsAttempted}</strong>
              </div>
            </div>

            {/* CEREBRO IA CENTRAL & REPORTE SEMANAL WHATSAPP */}
            {(() => {
              const brainData = computeWildWolvesBrainUpdate({
                id: selectedPlayer.id,
                name: selectedPlayer.name,
                jerseyNumber: selectedPlayer.jerseyNumber,
                division: selectedPlayer.division,
                position: selectedPlayer.position,
                heightCm: selectedPlayer.heightCm,
                weightKg: selectedPlayer.weightKg,
                dominantHand: selectedPlayer.dominantHand,
                careerStats: selectedPlayer.careerStats,
                biomechanicsScore: selectedPlayer.biomechanicsScore || 78,
                createdAt: selectedPlayer.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });

              return (
                <div className="bg-[#18181d] border border-[#d1fe17]/30 rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-[#d1fe17] uppercase flex items-center gap-1">
                      🧠 Cerebro Wild Wolves IA
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#d1fe17]/20 text-[#d1fe17] font-bold">
                      {brainData.readinessScore}% Energía
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-snug">
                    {brainData.adaptiveHeadline}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {brainData.topFlawTags.map((flaw, i) => (
                      <span key={i} className="text-[9px] font-mono bg-[#09090b] text-amber-400 px-1.5 py-0.5 rounded border border-amber-400/20">
                        ⚡ {flaw}
                      </span>
                    ))}
                  </div>
                  <a
                    href={brainData.weeklyWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#25D366]/20 hover:bg-[#25D366] hover:text-black text-[#25D366] border border-[#25D366]/40 font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs transition duration-200"
                  >
                    <span>📲 Enviar Reporte Semanal a Tutor (WhatsApp)</span>
                  </a>
                </div>
              );
            })()}

            {/* Acciones */}
            <button
              onClick={() => {
                setSelectedPlayer(null);
                if (onLaunchShootingSession) onLaunchShootingSession();
              }}
              className="w-full bg-[#d1fe17] text-black font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(209,254,23,0.3)]"
            >
              <Target className="w-4 h-4" />
              <span>Iniciar Sesión de Tiro con {selectedPlayer.name.split(' ')[0]}</span>
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL AGREGAR NUEVO JUGADOR */}
      {/* ======================================================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-6 max-w-md w-full space-y-4 relative shadow-2xl">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#1c1c22] text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#d1fe17]" />
              Registrar Nuevo Atleta Wild Wolves
            </h3>

            <form onSubmit={handleCreatePlayer} className="space-y-3 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1 font-mono">Nombre Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Rodrigo Mendoza"
                  value={newPlayerForm.name}
                  onChange={(e) => setNewPlayerForm(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#d1fe17]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1 font-mono">Número de Jersey</label>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    required
                    value={newPlayerForm.jerseyNumber}
                    onChange={(e) => setNewPlayerForm(prev => ({ ...prev, jerseyNumber: Number(e.target.value) }))}
                    className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#d1fe17]"
                  />
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1 font-mono">División</label>
                  <select
                    value={newPlayerForm.division}
                    onChange={(e) => setNewPlayerForm(prev => ({ ...prev, division: e.target.value as Division }))}
                    className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#d1fe17]"
                  >
                    <option value="Juvenil">Juvenil</option>
                    <option value="Varonil">Varonil</option>
                    <option value="Femenil">Femenil</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1 font-mono">Posición</label>
                  <select
                    value={newPlayerForm.position}
                    onChange={(e) => setNewPlayerForm(prev => ({ ...prev, position: e.target.value as Position }))}
                    className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-2 py-2 text-white focus:outline-none focus:border-[#d1fe17]"
                  >
                    <option value="Base">Base</option>
                    <option value="Escolta">Escolta</option>
                    <option value="Alero">Alero</option>
                    <option value="Ala-Pívot">Ala-Pívot</option>
                    <option value="Pívot">Pívot</option>
                  </select>
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1 font-mono">Estatura (cm)</label>
                  <input
                    type="number"
                    value={newPlayerForm.heightCm}
                    onChange={(e) => setNewPlayerForm(prev => ({ ...prev, heightCm: Number(e.target.value) }))}
                    className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-2 py-2 text-white focus:outline-none focus:border-[#d1fe17]"
                  />
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1 font-mono">Peso (kg)</label>
                  <input
                    type="number"
                    value={newPlayerForm.weightKg}
                    onChange={(e) => setNewPlayerForm(prev => ({ ...prev, weightKg: Number(e.target.value) }))}
                    className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-2 py-2 text-white focus:outline-none focus:border-[#d1fe17]"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-mono">Mano Hábil</label>
                <select
                  value={newPlayerForm.dominantHand}
                  onChange={(e) => setNewPlayerForm(prev => ({ ...prev, dominantHand: e.target.value as DominantHand }))}
                  className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#d1fe17]"
                >
                  <option value="Derecha">Derecha</option>
                  <option value="Izquierda">Izquierda</option>
                  <option value="Ambidiestro">Ambidiestro</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-[#d1fe17] text-black font-black py-3 rounded-2xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(209,254,23,0.3)] mt-4 min-h-[44px]"
              >
                <span>Guardar Atleta en Almacén Local</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
