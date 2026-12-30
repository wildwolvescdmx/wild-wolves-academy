'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { 
  Play, 
  Pause, 
  Trophy, 
  RotateCcw, 
  Mic, 
  MicOff, 
  Volume2, 
  Users, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Plus, 
  Minus, 
  ShieldAlert, 
  ChevronRight, 
  Square, 
  Circle, 
  Compass, 
  BookmarkCheck,
  Undo2,
  Film
} from 'lucide-react';
import { AthleteProfile, CourtZoneId } from '@/types/wildwolves';
import { courtVoice } from '@/utils/courtVoice';
import { useReliableCamera } from '@/hooks/useReliableCamera';
import { useSessionRecorder } from '@/hooks/useSessionRecorder';
import { whistleDetector, WhistleEvent } from '@/ai/audio/whistleDetector';
import { gameVoiceParser, ParsedGameVoiceCommand } from '@/ai/voice/gameVoiceParser';
import { 
  GameQuarter, 
  GamePlayLog, 
  GamePlayType, 
  PlayerBoxScoreStats, 
  MatchSessionState 
} from './types';
import { MatchSummaryGlassModal } from './MatchSummaryGlassModal';
import { offlineSyncEngine } from '@/services/offlineSyncEngine';

interface GameFilmMatchModeProps {
  roster: AthleteProfile[];
  onMatchSaved?: (matchState: MatchSessionState) => void;
}

export const GameFilmMatchMode: React.FC<GameFilmMatchModeProps> = ({
  roster = [],
  onMatchSaved,
}) => {
  // 1. Rock-Solid Camera Hook (Strictly reuse reliable camera)
  const {
    videoRef,
    isStreaming,
    status: cameraStatus,
    facingMode,
    startCamera,
    stopCamera,
    switchCamera,
    retry,
  } = useReliableCamera('environment');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 2. Video Recorder Hook
  const {
    isRecording,
    recordingSeconds,
    startRecording,
    stopRecording,
    latestClip,
    downloadClip,
  } = useSessionRecorder({
    videoRef,
    canvasRef,
  });

  // Match Header State
  const [opponentName, setOpponentName] = useState('Halcones Norte');
  const [category, setCategory] = useState('Juvenil Varonil');
  const [quarter, setQuarter] = useState<GameQuarter>('Q1');
  const [clockSeconds, setClockSeconds] = useState(600); // 10:00
  const [isClockRunning, setIsClockRunning] = useState(false);
  const [wildWolvesScore, setWildWolvesScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);

  // Active 5-Player Lock on Court
  const [activeFiveIds, setActiveFiveIds] = useState<string[]>(() => 
    roster.slice(0, 5).map(p => p.id)
  );
  const [isBenchDrawerOpen, setIsBenchDrawerOpen] = useState(false);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string>(
    activeFiveIds[0] || roster[0]?.id || ''
  );

  // Audio Whistle & Voice Detection Toggles
  const [isWhistleDetectionActive, setIsWhistleDetectionActive] = useState(false);
  const [isVoiceTaggerActive, setIsVoiceTaggerActive] = useState(false);
  const [lastWhistleEvent, setLastWhistleEvent] = useState<WhistleEvent | null>(null);
  const [voiceTranscriptFeedback, setVoiceTranscriptFeedback] = useState<string | null>(null);

  // Play-by-Play Logs & Undo State (5 seconds)
  const [plays, setPlays] = useState<GamePlayLog[]>([]);
  const [lastLoggedPlay, setLastLoggedPlay] = useState<GamePlayLog | null>(null);
  const [undoTimeoutId, setUndoTimeoutId] = useState<NodeJS.Timeout | null>(null);

  // Summary Sheet Modal
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [isCourtMaskVisible, setIsCourtMaskVisible] = useState(false);

  // Clock Countdown Timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isClockRunning && clockSeconds > 0) {
      interval = setInterval(() => {
        setClockSeconds((s) => Math.max(0, s - 1));
      }, 1000);
    } else if (clockSeconds === 0 && isClockRunning) {
      setIsClockRunning(false);
      courtVoice.speak(`Fin del cuarto ${quarter}`);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isClockRunning, clockSeconds, quarter]);

  const formatClock = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const remainingSecs = sec % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
  };

  // 5 Active Players Objects
  const activeFivePlayers = useMemo(() => {
    return activeFiveIds
      .map(id => roster.find(p => p.id === id))
      .filter((p): p is AthleteProfile => !!p);
  }, [activeFiveIds, roster]);

  const benchPlayers = useMemo(() => {
    return roster.filter(p => !activeFiveIds.includes(p.id));
  }, [roster, activeFiveIds]);

  // Whistle Detector Callback
  const handleWhistleDetected = useCallback((evt: WhistleEvent) => {
    setLastWhistleEvent(evt);
    courtVoice.speak('¡Silbato arbitral detectado!');
    const whistlePlay: GamePlayLog = {
      id: `play_${Date.now()}`,
      timestampSec: recordingSeconds,
      gameClock: formatClock(clockSeconds),
      quarter,
      playType: 'WHISTLE_EVENT',
      pointsAdded: 0,
      notes: `Silbato (${evt.frequencyHz} Hz)`,
    };
    setPlays(p => [whistlePlay, ...p]);
    setLastLoggedPlay(whistlePlay);
  }, [clockSeconds, quarter, recordingSeconds]);

  // Toggle Whistle Detection
  const toggleWhistleDetection = async () => {
    if (isWhistleDetectionActive) {
      whistleDetector.stopListening();
      setIsWhistleDetectionActive(false);
    } else {
      const ok = await whistleDetector.startListening(
        handleWhistleDetected,
        () => recordingSeconds
      );
      setIsWhistleDetectionActive(ok);
      if (ok) courtVoice.speak('Detección de silbato activada');
    }
  };

  // Log a match play
  const logGamePlay = useCallback((
    playType: GamePlayType, 
    athlete?: AthleteProfile, 
    customPoints: number = 0,
    zoneId?: CourtZoneId,
    notes?: string
  ) => {
    const newPlay: GamePlayLog = {
      id: `play_${Date.now()}`,
      timestampSec: recordingSeconds,
      gameClock: formatClock(clockSeconds),
      quarter,
      playType,
      athleteId: athlete?.id,
      jerseyNumber: athlete?.jerseyNumber,
      athleteName: athlete?.name,
      zoneId,
      pointsAdded: customPoints,
      notes,
      isRivalPlay: !athlete,
    };

    if (customPoints > 0) {
      if (athlete) {
        setWildWolvesScore(s => s + customPoints);
        courtVoice.playMakeChime();
      } else {
        setOpponentScore(s => s + customPoints);
      }
    } else if (playType.includes('MISS')) {
      courtVoice.playMissThump();
    }

    setPlays(prev => [newPlay, ...prev]);
    setLastLoggedPlay(newPlay);

    // 5-second undo timer
    if (undoTimeoutId) clearTimeout(undoTimeoutId);
    const timeout = setTimeout(() => {
      setLastLoggedPlay(null);
    }, 5000);
    setUndoTimeoutId(timeout);
  }, [clockSeconds, quarter, recordingSeconds, undoTimeoutId]);

  // Voice Command Callback
  const handleVoiceCommand = useCallback((cmd: ParsedGameVoiceCommand) => {
    setVoiceTranscriptFeedback(cmd.confirmationSpanish);
    courtVoice.speak(cmd.confirmationSpanish);

    // Match jersey to active 5
    const targetPlayer = activeFivePlayers.find(p => p.jerseyNumber === cmd.primaryJerseyNumber) || activeFivePlayers[0];

    switch (cmd.action) {
      case 'two_make':
        logGamePlay('2PT_MAKE', targetPlayer, 2, 'paint');
        break;
      case 'three_make':
        logGamePlay('3PT_MAKE', targetPlayer, 3, 'three_top_key');
        break;
      case 'one_ft_make':
        logGamePlay('FT_MAKE', targetPlayer, 1, 'paint');
        break;
      case 'shot_miss':
        logGamePlay('2PT_MISS', targetPlayer, 0, 'paint');
        break;
      case 'assist':
        logGamePlay('ASSIST', targetPlayer, 0);
        break;
      case 'rebound':
        logGamePlay('REBOUND_DEF', targetPlayer, 0);
        break;
      case 'steal':
        logGamePlay('STEAL', targetPlayer, 0);
        break;
      case 'foul':
        logGamePlay('FOUL', targetPlayer, 0);
        break;
      case 'turnover':
        logGamePlay('TURNOVER_VIOLATION', targetPlayer, 0);
        break;
      case 'rival_score':
        logGamePlay('RIVAL_2PT', undefined, 2, undefined, 'Canasta Rival');
        break;
    }

    setTimeout(() => setVoiceTranscriptFeedback(null), 3000);
  }, [activeFivePlayers, logGamePlay]);

  // Toggle Voice Tagger
  const toggleVoiceTagger = () => {
    if (isVoiceTaggerActive) {
      gameVoiceParser.stop();
      setIsVoiceTaggerActive(false);
    } else {
      const ok = gameVoiceParser.start(handleVoiceCommand);
      setIsVoiceTaggerActive(ok);
      if (ok) courtVoice.speak('Voz en duela activa');
    }
  };

  // Undo Last Play
  const handleUndoLastPlay = () => {
    if (!lastLoggedPlay) return;

    if (lastLoggedPlay.pointsAdded > 0) {
      if (!lastLoggedPlay.isRivalPlay) {
        setWildWolvesScore(s => Math.max(0, s - lastLoggedPlay.pointsAdded));
      } else {
        setOpponentScore(s => Math.max(0, s - lastLoggedPlay.pointsAdded));
      }
    }

    setPlays(prev => prev.filter(p => p.id !== lastLoggedPlay.id));
    setLastLoggedPlay(null);
    courtVoice.speak('Jugada deshecha');
  };

  // Swap Player from Bench to Court
  const handleSwapPlayer = (benchPlayerId: string, courtPlayerId: string) => {
    setActiveFiveIds(prev => prev.map(id => id === courtPlayerId ? benchPlayerId : id));
    setIsBenchDrawerOpen(false);
    courtVoice.speak('Cambio de jugador en duela');
  };

  // Compute Live Box Score
  const boxScoreData: PlayerBoxScoreStats[] = useMemo(() => {
    const statsMap: Record<string, PlayerBoxScoreStats> = {};

    roster.forEach(athlete => {
      statsMap[athlete.id] = {
        athleteId: athlete.id,
        name: athlete.name,
        jerseyNumber: athlete.jerseyNumber,
        points: 0,
        fgMakes: 0,
        fgAttempts: 0,
        threeMakes: 0,
        threeAttempts: 0,
        ftMakes: 0,
        ftAttempts: 0,
        assists: 0,
        rebounds: 0,
        steals: 0,
        blocks: 0,
        fouls: 0,
        turnovers: 0,
        effectiveFgPct: 0,
      };
    });

    plays.forEach(play => {
      if (!play.athleteId || !statsMap[play.athleteId]) return;
      const p = statsMap[play.athleteId];

      switch (play.playType) {
        case '2PT_MAKE':
          p.points += 2;
          p.fgMakes += 1;
          p.fgAttempts += 1;
          break;
        case '3PT_MAKE':
          p.points += 3;
          p.fgMakes += 1;
          p.fgAttempts += 1;
          p.threeMakes += 1;
          p.threeAttempts += 1;
          break;
        case 'FT_MAKE':
          p.points += 1;
          p.ftMakes += 1;
          p.ftAttempts += 1;
          break;
        case '2PT_MISS':
          p.fgAttempts += 1;
          break;
        case '3PT_MISS':
          p.fgAttempts += 1;
          p.threeAttempts += 1;
          break;
        case 'FT_MISS':
          p.ftAttempts += 1;
          break;
        case 'ASSIST':
          p.assists += 1;
          break;
        case 'REBOUND_OFF':
        case 'REBOUND_DEF':
          p.rebounds += 1;
          break;
        case 'STEAL':
          p.steals += 1;
          break;
        case 'BLOCK':
          p.blocks += 1;
          break;
        case 'FOUL':
          p.fouls += 1;
          break;
        case 'TURNOVER_VIOLATION':
          p.turnovers += 1;
          break;
      }
    });

    // Compute eFG%
    return Object.values(statsMap).map(p => {
      const eFg = p.fgAttempts > 0 
        ? Math.round(((p.fgMakes + 0.5 * p.threeMakes) / p.fgAttempts) * 100) 
        : 0;
      return { ...p, effectiveFgPct: eFg };
    });
  }, [roster, plays]);

  const activeAthleteObj = activeFivePlayers.find(p => p.id === selectedAthleteId) || activeFivePlayers[0];

  // Finalize Match
  const handleFinalizeMatch = () => {
    setIsClockRunning(false);
    if (isRecording) stopRecording();
    const finalMatch: MatchSessionState = {
      id: `match_${Date.now()}`,
      opponentName,
      category,
      quarter,
      gameClockSeconds: clockSeconds,
      isClockRunning: false,
      wildWolvesScore,
      opponentScore,
      activeFivePlayerIds: activeFiveIds,
      plays,
      isMatchFinalized: true,
      recordedVideoUrl: latestClip?.url,
      startTime: Date.now() - (600 - clockSeconds) * 1000,
      endTime: Date.now(),
    };

    // Enqueue match in Supabase offline sync queue
    offlineSyncEngine.enqueue('matches', 'insert', {
      opponent_name: opponentName,
      category,
      wolves_score: wildWolvesScore,
      rival_score: opponentScore,
      quarter_reached: quarter,
      box_score_json: boxScoreData,
    }).catch(() => {});

    if (onMatchSaved) {
      onMatchSaved(finalMatch);
    }
    setIsSummaryModalOpen(true);
  };

  return (
    <div className="space-y-3 font-sans w-full max-w-full select-none">
      {/* 1. MATCH HEADER & SCOREBOARD DOCK */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl space-y-2.5">
        {/* Opponent & Category bar */}
        <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[10px] font-mono text-zinc-400 uppercase font-bold">Rival:</span>
            <input
              type="text"
              value={opponentName}
              onChange={(e) => setOpponentName(e.target.value)}
              className="bg-[#09090b] border border-[#27272a] rounded-lg px-2 py-0.5 text-xs font-bold text-white max-w-[120px] focus:outline-none focus:border-[#d1fe17]"
            />
          </div>

          {/* Quarter selector */}
          <div className="flex items-center gap-1">
            {(['Q1', 'Q2', 'Q3', 'Q4', 'TE'] as GameQuarter[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuarter(q)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition ${
                  quarter === q
                    ? 'bg-[#d1fe17] text-black shadow'
                    : 'bg-zinc-900 border border-[#27272a] text-zinc-400 hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Live Score & Clock Display */}
        <div className="grid grid-cols-3 gap-2 items-center bg-[#09090b] p-2.5 rounded-xl border border-[#27272a] text-center">
          <div>
            <span className="text-[9px] font-mono text-[#d1fe17] uppercase block font-bold">
              Wild Wolves
            </span>
            <span className="text-2xl font-black font-mono text-white tabular-nums">
              {wildWolvesScore}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-center gap-1">
              <span className="text-lg font-black font-mono text-white tabular-nums">
                {formatClock(clockSeconds)}
              </span>
              <button
                type="button"
                onClick={() => setIsClockRunning(!isClockRunning)}
                className={`p-1 rounded-lg transition ${
                  isClockRunning ? 'bg-amber-500 text-black' : 'bg-emerald-500 text-black'
                }`}
                title={isClockRunning ? 'Pausar Reloj' : 'Iniciar Reloj'}
              >
                {isClockRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-black" />}
              </button>
            </div>
            <span className="text-[8px] font-mono text-zinc-500 block">
              {quarter} • 10 MIN
            </span>
          </div>

          <div>
            <span className="text-[9px] font-mono text-rose-400 uppercase block font-bold truncate">
              {opponentName}
            </span>
            <span className="text-2xl font-black font-mono text-zinc-300 tabular-nums">
              {opponentScore}
            </span>
          </div>
        </div>

        {/* Tools row: Recorder, Whistle & Voice Tagger */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap pt-1 border-t border-[#27272a]">
          <div className="flex items-center gap-1.5">
            {/* Record Game Button */}
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer shadow active:scale-95 ${
                isRecording
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-[#18181b] border border-[#27272a] text-zinc-200'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-3 h-3 fill-white" />
                  <span className="font-mono tabular-nums">⏹ {recordingSeconds}s</span>
                </>
              ) : (
                <>
                  <Circle className="w-3 h-3 fill-rose-500 text-rose-500" />
                  <span>Grabar Partido</span>
                </>
              )}
            </button>

            {/* Whistle Detector Toggle */}
            <button
              type="button"
              onClick={toggleWhistleDetection}
              className={`px-2 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1 transition border ${
                isWhistleDetectionActive
                  ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                  : 'bg-zinc-900 border-[#27272a] text-zinc-400'
              }`}
              title="Detectar silbato de árbitro vía FFT de audio"
            >
              <Mic className="w-3 h-3" />
              <span>Silbato {isWhistleDetectionActive ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Voice Tagger Toggle */}
            <button
              type="button"
              onClick={toggleVoiceTagger}
              className={`px-2 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1 transition border ${
                isVoiceTaggerActive
                  ? 'bg-[#d1fe17]/20 border-[#d1fe17] text-[#d1fe17]'
                  : 'bg-zinc-900 border-[#27272a] text-zinc-400'
              }`}
              title="Reconocimiento de voz de jugadas (es-MX)"
            >
              <Volume2 className="w-3 h-3" />
              <span>Voz {isVoiceTaggerActive ? 'ON' : 'OFF'}</span>
            </button>

            {/* Finalizar Partido */}
            <button
              type="button"
              onClick={handleFinalizeMatch}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-[#d1fe17] text-black text-xs font-black transition cursor-pointer shadow"
            >
              Finalizar
            </button>
          </div>
        </div>
      </div>

      {/* 2. CAMERA VIEWPORT FOR GAME RECORDING (Lag-free direct video) */}
      <div className="relative w-full aspect-[16/9] bg-zinc-950 border-2 border-[#27272a] rounded-2xl overflow-hidden shadow-2xl">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            isStreaming ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Optional 4-Corner Court Framing Mask */}
        {isCourtMaskVisible && isStreaming && (
          <div className="absolute inset-2 border-2 border-dashed border-[#d1fe17]/60 pointer-events-none z-10 rounded-xl">
            <span className="absolute top-1 left-2 text-[8px] font-mono text-[#d1fe17] bg-black/60 px-1 rounded">
              Límites de Duela Carmen Serdán
            </span>
          </div>
        )}

        {/* Overlay Card when camera is inactive */}
        {!isStreaming && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#0c0d10] to-[#121215] text-center">
            <Trophy className="w-8 h-8 text-zinc-600 mb-1.5 animate-pulse" />
            <h4 className="text-xs font-black uppercase text-zinc-300">
              Cámara de Partido en Espera
            </h4>
            <button
              type="button"
              onClick={() => startCamera()}
              className="mt-2.5 px-4 py-2 rounded-xl bg-[#d1fe17] text-black text-xs font-black shadow-lg cursor-pointer hover:brightness-110"
            >
              Iniciar Transmisión
            </button>
          </div>
        )}

        {/* Whistle Bookmark Flash Alert */}
        {lastWhistleEvent && (
          <div className="absolute top-2 left-2 z-30 px-2.5 py-1 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-[10px] font-mono font-bold flex items-center gap-1.5 animate-in fade-in">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>Silbato Detectado • {lastWhistleEvent.frequencyHz} Hz</span>
          </div>
        )}

        {/* Voice Feedback Banner */}
        {voiceTranscriptFeedback && (
          <div className="absolute bottom-2 inset-x-2 z-30 p-2 rounded-xl bg-black/85 backdrop-blur-md border border-[#d1fe17]/50 text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 animate-in slide-in-from-bottom">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#d1fe17]" />
            <span>{voiceTranscriptFeedback}</span>
          </div>
        )}

        {/* Undo Toast Action */}
        {lastLoggedPlay && (
          <div className="absolute top-2 right-2 z-30 flex items-center gap-1.5 animate-in fade-in">
            <button
              type="button"
              onClick={handleUndoLastPlay}
              className="px-2.5 py-1 rounded-xl bg-zinc-900/90 border border-amber-500/60 text-amber-300 text-[10px] font-mono font-bold flex items-center gap-1 shadow-lg active:scale-95"
            >
              <Undo2 className="w-3 h-3" />
              <span>Deshacer {lastLoggedPlay.playType}</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. "5 EN DUELA" ACTIVE PLAYER SELECTOR ROW + CAMBIO DRAWER */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#d1fe17]" />
            <span>5 en Duela Activos:</span>
          </span>
          <button
            type="button"
            onClick={() => setIsBenchDrawerOpen(!isBenchDrawerOpen)}
            className="text-[10px] font-mono font-bold text-[#d1fe17] hover:underline"
          >
            {isBenchDrawerOpen ? 'Cerrar Banca' : 'Cambio / Banca ➔'}
          </button>
        </div>

        {/* The 5 Jersey Pills */}
        <div className="grid grid-cols-5 gap-1.5">
          {activeFivePlayers.map((player) => {
            const isSelected = player.id === selectedAthleteId;
            const foulCount = boxScoreData.find(b => b.athleteId === player.id)?.fouls || 0;

            return (
              <button
                key={player.id}
                type="button"
                onClick={() => setSelectedAthleteId(player.id)}
                className={`p-1.5 rounded-xl border text-center transition cursor-pointer relative ${
                  isSelected
                    ? 'bg-[#1e1e24] border-[#d1fe17] text-white shadow-[0_0_10px_rgba(209,254,23,0.2)]'
                    : 'bg-[#09090b] border-[#27272a] text-zinc-400 hover:text-white'
                }`}
              >
                <span className="text-xs font-black font-mono block text-[#d1fe17]">
                  #{player.jerseyNumber}
                </span>
                <span className="text-[9px] font-bold truncate block">
                  {player.name.split(' ')[0]}
                </span>
                {foulCount >= 4 && (
                  <span className="absolute -top-1 -right-1 px-1 rounded-full bg-rose-600 text-white text-[7px] font-black font-mono">
                    {foulCount}F
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bench Substitution Panel */}
        {isBenchDrawerOpen && (
          <div className="pt-2 border-t border-[#27272a] space-y-1.5 animate-in fade-in">
            <span className="text-[9px] font-mono uppercase text-zinc-400 block font-bold">
              Selecciona jugador de banca para sustituir a #{activeAthleteObj?.jerseyNumber} {activeAthleteObj?.name.split(' ')[0]}:
            </span>
            <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
              {benchPlayers.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => handleSwapPlayer(bp.id, selectedAthleteId)}
                  className="p-1.5 rounded-lg bg-[#09090b] hover:bg-zinc-800 border border-[#27272a] text-left flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-white">#{bp.jerseyNumber} {bp.name}</span>
                  <span className="text-[9px] text-[#d1fe17] font-mono">Entrar ➔</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. 2-TAP FAST BENCH TAGGING DOCK */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono text-zinc-400 uppercase font-bold">
            Registrar Jugada para: <strong className="text-white">#{activeAthleteObj?.jerseyNumber} {activeAthleteObj?.name}</strong>
          </span>
          <button
            type="button"
            onClick={() => logGamePlay('RIVAL_2PT', undefined, 2, undefined, 'Anotación Rival')}
            className="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold"
          >
            +2 Rival
          </button>
        </div>

        {/* Fast Action Buttons Grid */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => logGamePlay('2PT_MAKE', activeAthleteObj, 2, 'paint')}
            className="py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/60 rounded-xl text-emerald-300 font-black text-xs transition active:scale-95 cursor-pointer text-center"
          >
            +2 Enc
          </button>
          <button
            type="button"
            onClick={() => logGamePlay('3PT_MAKE', activeAthleteObj, 3, 'three_top_key')}
            className="py-2.5 bg-[#d1fe17]/20 hover:bg-[#d1fe17]/30 border border-[#d1fe17]/60 rounded-xl text-[#d1fe17] font-black text-xs transition active:scale-95 cursor-pointer text-center"
          >
            +3 Triple
          </button>
          <button
            type="button"
            onClick={() => logGamePlay('FT_MAKE', activeAthleteObj, 1, 'paint')}
            className="py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/60 rounded-xl text-cyan-300 font-black text-xs transition active:scale-95 cursor-pointer text-center"
          >
            +1 TL
          </button>
          <button
            type="button"
            onClick={() => logGamePlay('2PT_MISS', activeAthleteObj, 0, 'paint')}
            className="py-2.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/60 rounded-xl text-rose-300 font-black text-xs transition active:scale-95 cursor-pointer text-center"
          >
            Fallo
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => logGamePlay('ASSIST', activeAthleteObj, 0)}
            className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] rounded-xl text-zinc-200 font-bold text-xs transition active:scale-95 cursor-pointer"
          >
            Asist
          </button>
          <button
            type="button"
            onClick={() => logGamePlay('REBOUND_DEF', activeAthleteObj, 0)}
            className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] rounded-xl text-zinc-200 font-bold text-xs transition active:scale-95 cursor-pointer"
          >
            Rebote
          </button>
          <button
            type="button"
            onClick={() => logGamePlay('STEAL', activeAthleteObj, 0)}
            className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] rounded-xl text-zinc-200 font-bold text-xs transition active:scale-95 cursor-pointer"
          >
            Robo
          </button>
          <button
            type="button"
            onClick={() => logGamePlay('FOUL', activeAthleteObj, 0)}
            className="py-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 rounded-xl text-amber-300 font-bold text-xs transition active:scale-95 cursor-pointer"
          >
            Falta
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => logGamePlay('TURNOVER_VIOLATION', activeAthleteObj, 0, undefined, 'Violación / Pérdida')}
            className="py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] rounded-xl text-zinc-400 font-mono text-[10px] font-bold"
          >
            Viola / Pasos / Pérdida
          </button>
          <button
            type="button"
            onClick={() => setIsSummaryModalOpen(true)}
            className="py-1.5 bg-[#18181b] hover:bg-zinc-800 border border-white/10 rounded-xl text-zinc-300 font-mono text-[10px] font-bold flex items-center justify-center gap-1"
          >
            <Trophy className="w-3 h-3 text-[#d1fe17]" />
            <span>Ver Box Score Vivo ({plays.length})</span>
          </button>
        </div>
      </div>

      {/* 5. MATCH SUMMARY & BOX SCORE MODAL */}
      <MatchSummaryGlassModal
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        matchState={{
          id: `match_${Date.now()}`,
          opponentName,
          category,
          quarter,
          gameClockSeconds: clockSeconds,
          isClockRunning,
          wildWolvesScore,
          opponentScore,
          activeFivePlayerIds: activeFiveIds,
          plays,
          isMatchFinalized: false,
          recordedVideoUrl: latestClip?.url,
          startTime: Date.now(),
        }}
        boxScore={boxScoreData}
        onPlayClip={(p) => {
          courtVoice.speak(`Reproduciendo jugada en minuto ${p.gameClock}`);
        }}
      />
    </div>
  );
};
