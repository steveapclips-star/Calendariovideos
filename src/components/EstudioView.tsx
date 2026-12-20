import React, { useState } from 'react';
import {
  ArrowLeft,
  Download,
  Eye,
  EyeOff,
  Lock,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Scissors,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AudioConfig,
  CalendarDay,
  ColorPalette,
  ParamValues,
  StorySettings,
  VoiceoverTrack,
} from '../types/studio';
import { CompiledDrawFn } from '../engine/runner';
import { StudioCanvas } from './StudioCanvas';
import { SceneEditorPanel } from './SceneEditorPanel';
import { BACKDROP_PREVIEW, formatMmSs } from '../data/calendarStorage';

interface EstudioViewProps {
  selectedDay: CalendarDay | null;
  projectTitle: string;
  story: StorySettings | null;
  activeSceneIndex: number;
  drawFn: CompiledDrawFn | null;
  compileError: string | null;
  runtimeError: string | null;
  onRuntimeError: (err: string | null) => void;
  params: ParamValues;
  palette: ColorPalette;
  audioConfig: AudioConfig;
  voiceover: VoiceoverTrack | null;
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  loop: boolean;
  speed: number;
  showSafeZone: boolean;
  timeRef: React.MutableRefObject<number>;
  resetSignal: number;
  onTimeUpdate: (t: number) => void;
  onPlaybackEnd: () => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleLoop: () => void;
  onCycleSpeed: () => void;
  onToggleMute: () => void;
  onToggleSafeZone: () => void;
  onScrub: (sec: number) => void;
  onJumpToScene: (idx: number) => void;
  onChangeStory: (next: StorySettings) => void;
  onOpenExport: () => void;
  onBackToCalendar: () => void;
}

type StudioSubTab = 'editor' | 'escenas' | 'guion';

export const EstudioView: React.FC<EstudioViewProps> = ({
  selectedDay,
  projectTitle,
  story,
  activeSceneIndex,
  drawFn,
  compileError,
  runtimeError,
  onRuntimeError,
  params,
  palette,
  audioConfig,
  voiceover,
  duration,
  currentTime,
  isPlaying,
  loop,
  speed,
  showSafeZone,
  timeRef,
  resetSignal,
  onTimeUpdate,
  onPlaybackEnd,
  onTogglePlay,
  onRestart,
  onToggleLoop,
  onCycleSpeed,
  onToggleMute,
  onToggleSafeZone,
  onScrub,
  onJumpToScene,
  onChangeStory,
  onOpenExport,
  onBackToCalendar,
}) => {
  const [subTab, setSubTab] = useState<StudioSubTab>('editor');
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const sceneBlocks = React.useMemo(() => {
    if (!story || duration <= 0) return [];
    let cursor = 0;
    return story.scenes.map((sc, i) => {
      const dur = Math.max(0.8, Number(sc.duration) || 3);
      const start = cursor;
      cursor += dur;
      return {
        index: i,
        scene: sc,
        start,
        dur,
        widthPct: Math.max(3, (dur / duration) * 100),
        bp: BACKDROP_PREVIEW[sc.backdrop] || BACKDROP_PREVIEW.estadio,
      };
    });
  }, [story, duration]);

  const timeTicks = React.useMemo(() => {
    const step = duration <= 25 ? 4 : duration <= 45 ? 8 : 10;
    const ticks: number[] = [];
    for (let s = 0; s <= Math.ceil(duration); s += step) {
      if (s <= duration) ticks.push(s);
    }
    return ticks;
  }, [duration]);

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#09090B] overflow-hidden">
      {/* Studio Breadcrumb & Sub-tabs Header (mirrors Screenshot 4) */}
      <div className="shrink-0 px-4 lg:px-5 pt-3.5 pb-2.5 border-b border-[#232329] bg-[#0D0D10] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToCalendar}
              className="p-1.5 rounded-lg bg-[#18181D] hover:bg-[#23232B] text-[#A1A1AA] hover:text-white transition-colors"
              title="Volver al calendario"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#8E939E] whitespace-nowrap">Estudio 9:16</span>
              <span className="text-[#3F3F46]">›</span>
              <h1 className="font-bold text-white truncate">
                {selectedDay ? `Día ${selectedDay.day} · ${selectedDay.title}` : projectTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSafeZone}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showSafeZone
                  ? 'bg-white/10 border-white/25 text-white'
                  : 'bg-[#18181D] border-[#232329] text-[#A1A1AA] hover:text-white'
              }`}
            >
              {showSafeZone ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              Guía Shorts
            </button>
            <button
              type="button"
              onClick={onOpenExport}
              className="px-3.5 py-1.5 rounded-lg bg-[#C8FF00] hover:bg-[#D8FF3D] text-[#09090B] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar MP4
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium">
          {(
            [
              { id: 'editor', label: 'Editor' },
              { id: 'escenas', label: 'Ajustar escenas' },
              { id: 'guion', label: 'Guion y subtítulos' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`pb-1.5 border-b-2 whitespace-nowrap transition-colors ${
                subTab === t.id
                  ? 'border-[#C8FF00] text-white'
                  : 'border-transparent text-[#8E939E] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Upper Split Workspace: 9:16 Player + Scene Queue */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 p-3.5 overflow-hidden">
        {/* Left: Live 9:16 Video Monitor */}
        <div className="lg:w-[44%] xl:w-[40%] shrink-0 min-h-[300px] lg:min-h-0 rounded-xl bg-[#111114] border border-[#232329] flex flex-col overflow-hidden">
          <div className="px-3 py-2 flex items-center justify-between text-[11px] font-mono-code tabular-nums text-[#8E939E] border-b border-[#232329]">
            <span>9:16 | 1080×1920</span>
            <span>
              Escena {activeSceneIndex + 1} / {story?.scenes.length || 0}
            </span>
          </div>

          <div className="flex-1 min-h-0 relative overflow-hidden bg-[#070709]">
            <StudioCanvas
              mode="story"
              story={story}
              drawFn={drawFn}
              compileError={compileError}
              runtimeError={runtimeError}
              onRuntimeError={onRuntimeError}
              params={params}
              palette={palette}
              audioConfig={audioConfig}
              duration={duration}
              isPlaying={isPlaying}
              loop={loop}
              speed={speed}
              showSafeZone={showSafeZone}
              timeRef={timeRef}
              resetSignal={resetSignal}
              onTimeUpdate={onTimeUpdate}
              onPlaybackEnd={onPlaybackEnd}
            />
          </div>

          {/* Player Transport Controls */}
          <div className="shrink-0 px-3 py-2.5 border-t border-[#232329] bg-[#121215] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                className="w-8 h-8 rounded-full bg-white text-[#09090B] hover:bg-[#C8FF00] flex items-center justify-center transition-colors shrink-0"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/[0.06]"
                title="Reiniciar"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <span className="pl-1 font-mono-code text-xs tabular-nums text-white whitespace-nowrap">
                {formatMmSs(currentTime)}{' '}
                <span className="text-[#71717A]">/ {formatMmSs(duration)}</span>
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onCycleSpeed}
                className="px-2 py-1 rounded-md text-[11px] font-mono-code tabular-nums text-[#D4D4D8] hover:bg-white/[0.06]"
              >
                {speed}×
              </button>
              <button
                type="button"
                onClick={onToggleLoop}
                className={`p-1.5 rounded-md ${
                  loop ? 'text-[#C8FF00] bg-[#C8FF00]/12' : 'text-[#8E939E] hover:text-white'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className={`p-1.5 rounded-md ${
                  audioConfig.enabled ? 'text-white' : 'text-[#71717A]'
                }`}
              >
                {audioConfig.enabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Scene Queue Cards OR Detailed Editor */}
        <div className="flex-1 min-w-0 min-h-0 rounded-xl bg-[#111114] border border-[#232329] flex flex-col overflow-hidden">
          {subTab === 'editor' && story ? (
            <div className="flex-1 min-h-0 flex flex-col p-4 gap-3 overflow-hidden">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <h2 className="text-sm font-bold text-white">Cola de escenas</h2>
                <span className="text-[11px] font-mono-code text-[#8E939E] tabular-nums">
                  {story.scenes.length} planos
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-x-auto pb-1">
                <div className="flex gap-3 h-full min-h-[180px]">
                  {sceneBlocks.map(({ index, scene, dur, bp }) => {
                    const isActive = index === activeSceneIndex;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => onJumpToScene(index)}
                        className="w-[152px] shrink-0 text-left flex flex-col rounded-xl overflow-hidden border transition-all cursor-pointer bg-[#16161B] hover:bg-[#1C1C23]"
                        style={{
                          borderColor: isActive ? '#C8FF00' : '#232329',
                          boxShadow: isActive ? '0 0 0 1px #C8FF00' : undefined,
                        }}
                      >
                        <div
                          className="flex-1 min-h-[110px] p-2.5 flex flex-col justify-between relative"
                          style={{ background: bp.gradient }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                          <span className="relative self-start font-mono-code text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/55 text-white tabular-nums">
                            {dur.toFixed(1)}s
                          </span>
                          <p className="relative text-[11px] font-bold text-white leading-tight line-clamp-2">
                            {(scene.headline || '').replace(/\*/g, '')}
                          </p>
                        </div>
                        <div className="p-2.5 space-y-0.5 border-t border-[#232329]">
                          <p className="text-[11px] font-semibold text-white truncate">
                            Escena {index + 1}
                          </p>
                          <p
                            className={`text-[10px] font-medium truncate ${
                              isActive ? 'text-[#C8FF00]' : 'text-[#8E939E]'
                            }`}
                          >
                            {bp.label}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
                <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#C8FF00]/12 border border-[#C8FF00]/30 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4 text-[#C8FF00]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">Edición aislada + candado</p>
                    <p className="text-[10px] text-[#8E939E] truncate">
                      Cambia una escena sin mover las demás
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#222228] flex items-center justify-center shrink-0">
                    <Subtitles className="w-4 h-4 text-[#38BDF8]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">Subtítulos palabra a palabra</p>
                    <p className="text-[10px] text-[#8E939E] truncate">
                      {voiceover ? 'Sincronizados con tu MP3 real' : 'Listos para enlazar tu audio'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : subTab === 'escenas' && story ? (
            <div className="flex-1 min-h-0 overflow-hidden">
              <SceneEditorPanel
                story={story}
                activeSceneIndex={activeSceneIndex}
                onChangeStory={onChangeStory}
                onJumpToScene={onJumpToScene}
              />
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
              <h2 className="text-sm font-bold text-white">Guion completo por escena</h2>
              {story?.scenes.map((sc, idx) => (
                <div
                  key={sc.id}
                  onClick={() => onJumpToScene(idx)}
                  className={`rounded-xl border p-3 cursor-pointer transition-colors ${
                    idx === activeSceneIndex
                      ? 'bg-[#C8FF00]/[0.07] border-[#C8FF00]/60'
                      : 'bg-[#16161B] border-[#232329] hover:bg-[#1C1C23]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-code text-[#8E939E] mb-1">
                    <span className={idx === activeSceneIndex ? 'text-[#C8FF00] font-semibold' : ''}>
                      Escena {idx + 1} · {BACKDROP_PREVIEW[sc.backdrop]?.label || sc.backdrop}
                    </span>
                    <span className="tabular-nums">{sc.duration.toFixed(2)}s</span>
                  </div>
                  <p className="text-xs text-[#E4E4E7] leading-relaxed">
                    {sc.narration || sc.headline}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lower Multi-Track Timeline Dock (mirrors Screenshot 4) */}
      <div className="shrink-0 mx-3.5 mb-3.5 rounded-xl bg-[#111114] border border-[#232329] overflow-hidden">
        {/* Timeline Toolbar */}
        <div className="px-3.5 py-2 border-b border-[#232329] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <span className="font-mono-code text-[11px] text-[#8E939E] tabular-nums">9:16</span>
            <span>Línea de tiempo</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#9CA3AF]">
            <span className="flex items-center gap-1 whitespace-nowrap">
              <Scissors className="w-3 h-3 text-[#C8FF00]" />
              {selectedDay?.audioMeta?.trimmedSeconds
                ? `-${selectedDay.audioMeta.trimmedSeconds.toFixed(1)}s silencio`
                : 'Sin recorte extra'}
            </span>
            <span className="hidden sm:inline font-mono-code tabular-nums text-[#D4D4D8]">
              {duration.toFixed(1)}s total
            </span>
          </div>
        </div>

        {/* Tracks Area */}
        <div className="relative px-3.5 py-2.5 space-y-2 select-none">
          {/* Playhead vertical ruler overlay */}
          <div className="flex items-center gap-3">
            <div className="w-28 shrink-0" />
            <div className="relative flex-1 h-4 font-mono-code text-[10px] text-[#71717A] tabular-nums">
              {timeTicks.map((s) => (
                <span
                  key={s}
                  className="absolute top-0 -translate-x-1/2"
                  style={{ left: `${duration > 0 ? (s / duration) * 100 : 0}%` }}
                >
                  00:{String(s).padStart(2, '0')}
                </span>
              ))}
            </div>
          </div>

          {/* Scrubbable track stack */}
          <div className="relative space-y-1.5">
            {/* Playhead white line spanning all 3 tracks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 z-20"
              style={{
                left: `calc(7.75rem + (100% - 7.75rem) * ${progressPct / 100})`,
              }}
            >
              <div className="w-[1.5px] h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
              <div className="w-2.5 h-2.5 rounded-sm bg-white -ml-[4px] -mt-[calc(100%+12px)] absolute top-0" />
            </div>

            {/* Track 1: Escenas (9:16) */}
            <div className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-[11px] font-medium text-[#A1A1AA] truncate">
                Escenas (9:16)
              </span>
              <div className="flex-1 h-9 rounded-lg bg-[#0B0B0E] border border-[#232329] p-0.5 flex gap-0.5 overflow-hidden">
                {sceneBlocks.map(({ index, widthPct, bp }) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => onJumpToScene(index)}
                    style={{ width: `${widthPct}%`, background: bp.gradient }}
                    title={`Escena ${index + 1}: ${bp.label}`}
                    className={`h-full rounded-sm px-1.5 flex items-center text-[10px] font-semibold text-white/90 truncate transition-opacity cursor-pointer ${
                      index === activeSceneIndex ? 'ring-1 ring-[#C8FF00]' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span className="truncate">{index + 1}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Track 2: Voz / Audio MP3 (Lime-framed real waveform like Screenshot 4!) */}
            <div className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-[11px] font-medium text-[#C8FF00] truncate">
                Voz ElevenLabs
              </span>
              <div className="relative flex-1 h-9 rounded-lg bg-[#0B0B0E] border-[1.5px] border-[#C8FF00]/80 px-1.5 flex items-center gap-[1.5px] overflow-hidden shadow-[0_0_16px_rgba(200,255,0,0.08)]">
                {voiceover?.peaks && voiceover.peaks.length > 0 ? (
                  voiceover.peaks.map((amp, i) => {
                    const pct = (i / voiceover.peaks!.length) * 100;
                    const played = pct <= progressPct;
                    return (
                      <div
                        key={i}
                        className="flex-1 rounded-full"
                        style={{
                          height: `${Math.max(12, Math.round(amp * 86))}%`,
                          backgroundColor: played ? '#C8FF00' : 'rgba(200, 255, 0, 0.28)',
                        }}
                      />
                    );
                  })
                ) : (
                  <span className="text-[11px] text-[#71717A] px-2">
                    Suelta tu MP3 en el panel izquierdo (Audio) para ver la onda real
                  </span>
                )}
              </div>
            </div>

            {/* Track 3: Subtítulos */}
            <div className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-[11px] font-medium text-[#A1A1AA] truncate">
                Subtítulos
              </span>
              <div className="flex-1 h-6 rounded-md bg-[#0B0B0E] border border-[#232329] p-0.5 flex gap-0.5 overflow-hidden">
                {sceneBlocks.map(({ index, widthPct, scene }) => (
                  <div
                    key={index}
                    style={{ width: `${widthPct}%` }}
                    className={`h-full rounded-sm px-1.5 flex items-center text-[9px] truncate ${
                      scene.wordTimings && scene.wordTimings.length > 0
                        ? 'bg-[#38BDF8]/18 text-[#7DD3FC]'
                        : 'bg-[#1D1D24] text-[#71717A]'
                    }`}
                  >
                    <span className="truncate">{(scene.narration || scene.headline).slice(0, 22)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Invisible scrubber over tracks for instant drag seeking */}
            <input
              type="range"
              min={0}
              max={Math.max(0.1, duration)}
              step={0.01}
              value={currentTime}
              onChange={(e) => onScrub(Number(e.target.value))}
              aria-label="Posición de la línea de tiempo"
              className="studio-scrubber absolute top-0 bottom-0 right-0 z-30 opacity-0 cursor-ew-resize"
              style={{ width: 'calc(100% - 7.75rem)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
