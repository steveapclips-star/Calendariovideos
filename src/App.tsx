import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Film,
  LayoutDashboard,
  PanelLeft,
  Upload,
} from 'lucide-react';
import {
  ANIMATION_TEMPLATES,
  getDefaultParamsForTemplate,
  getTemplateById,
} from './data/templates';
import { getPaletteById } from './data/palettes';
import { compileAnimationCode } from './engine/runner';
import { extractWaveformPeaks, liveAudio } from './engine/audioSynth';
import {
  alignScenesToAudioBuffer,
  trimSilenceAndBuildWav,
} from './engine/localAudioSync';
import { getSceneAtTime, getTotalStoryDuration } from './engine/storyRenderer';
import {
  createMonthLabel,
  getDaysInMonth,
  getShortMonthLabel,
  loadMonthPlan,
  saveMonthPlan,
} from './data/calendarStorage';
import {
  loadPlanFromIndexedDb,
  parseSingleVideoJson,
  pruneOldPublishedDays,
  savePlanToIndexedDb,
} from './lib/localDb';
import { mergeRegisteredEpisodesIntoPlan } from './data/episodes';
import {
  AudioConfig,
  CalendarDay,
  DayStatus,
  MonthPlan,
  ParamValues,
  StorySettings,
  VideoAnalytics,
  VoiceoverTrack,
  WorkspaceView,
  YouTubePack,
} from './types/studio';
import { LeftCreatorRail } from './components/LeftCreatorRail';
import { CalendarView } from './components/CalendarView';
import { ResumenView } from './components/ResumenView';
import { EstudioView } from './components/EstudioView';
import { AnalisisView } from './components/AnalisisView';
import { ExportModal } from './components/ExportModal';

function cloneStory(story?: StorySettings): StorySettings | null {
  if (!story) return null;
  return {
    ...story,
    scenes: story.scenes.map((s) => ({ ...s })),
  };
}

function buildYoutubePackFromDay(day: CalendarDay): YouTubePack {
  const tagsClean = day.descriptions.hashtags.map((h) => h.replace(/^#/, ''));
  return {
    title: day.title,
    description: `${day.descriptions.medium}\n\n${day.descriptions.hashtags.join(' ')}`,
    tags: tagsClean,
    pinnedComment: day.story.scenes[day.story.scenes.length - 1]?.narration || day.hook,
  };
}

export default function App() {
  const initialTemplate = ANIMATION_TEMPLATES[0];

  const [monthPlan, setMonthPlan] = useState<MonthPlan>(() => loadMonthPlan());
  const [activeView, setActiveView] = useState<WorkspaceView>('calendario');
  const [selectedDayId, setSelectedDayId] = useState<string | null>(() => {
    const p = loadMonthPlan();
    return p.days[0]?.id ?? null;
  });
  const [railOpenMobile, setRailOpenMobile] = useState(false);

  const [projectTitle, setProjectTitle] = useState<string>(
    () => loadMonthPlan().days[0]?.title || initialTemplate.name
  );
  const [story, setStory] = useState<StorySettings | null>(() => {
    const first = loadMonthPlan().days[0];
    return cloneStory(first?.story || initialTemplate.storyDefaults);
  });
  const [params] = useState<ParamValues>(() =>
    getDefaultParamsForTemplate(initialTemplate)
  );
  const [paletteId, setPaletteId] = useState<string>(initialTemplate.defaultPaletteId);
  const [audioConfig, setAudioConfig] = useState<AudioConfig>({
    ...initialTemplate.defaultAudio,
  });
  const [voiceover, setVoiceover] = useState<VoiceoverTrack | null>(null);
  const [audioTrimLoading, setAudioTrimLoading] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const hydratedFromIdbRef = useRef(false);

  const timeRef = useRef<number>(0);
  const voiceAudioElRef = useRef<HTMLAudioElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const voiceoverByDayRef = useRef<Map<string, VoiceoverTrack>>(new Map());
  const selectedDayIdRef = useRef<string | null>(selectedDayId);
  selectedDayIdRef.current = selectedDayId;

  const selectedDay = useMemo(
    () => monthPlan.days.find((d) => d.id === selectedDayId) ?? null,
    [monthPlan.days, selectedDayId]
  );

  const activeTemplate = useMemo(() => getTemplateById(initialTemplate.id), [initialTemplate.id]);
  const palette = useMemo(() => getPaletteById(paletteId), [paletteId]);
  const compiled = useMemo(
    () => compileAnimationCode(activeTemplate.code),
    [activeTemplate.code]
  );

  const duration = useMemo(() => {
    if (story) return getTotalStoryDuration(story);
    return initialTemplate.defaultDuration;
  }, [story, initialTemplate.defaultDuration]);

  const activeSceneInfo = useMemo(() => {
    if (story) return getSceneAtTime(story, currentTime);
    return null;
  }, [story, currentTime]);

  const youtubePack = useMemo<YouTubePack | null>(
    () => (selectedDay ? buildYoutubePackFromDay(selectedDay) : null),
    [selectedDay]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2700);
  }, []);

  // Hydrate from IndexedDB (auto-migrating localStorage) & auto-merge new multi-IA episodes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const idbPlan = await loadPlanFromIndexedDb();
      if (cancelled) return;
      const basePlan = idbPlan ?? loadMonthPlan();
      const { plan: merged, addedCount } = mergeRegisteredEpisodesIntoPlan(basePlan);
      hydratedFromIdbRef.current = true;
      setMonthPlan(merged);
      await savePlanToIndexedDb(merged);
      if (addedCount > 0) {
        showToast(
          `${addedCount} episodio${addedCount === 1 ? '' : 's'} nuevo${addedCount === 1 ? '' : 's'} sincronizado${addedCount === 1 ? '' : 's'} en el calendario`
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  // Persist every change automatically to IndexedDB (+ lightweight localStorage fallback)
  useEffect(() => {
    if (!hydratedFromIdbRef.current) return;
    void savePlanToIndexedDb(monthPlan);
    saveMonthPlan(monthPlan);
  }, [monthPlan]);

  // Sync HTML <audio> playback with live preview
  useEffect(() => {
    const el = voiceAudioElRef.current;
    if (!el || !voiceover) return;
    el.volume = Math.max(0, Math.min(1, audioConfig.voiceVolume ?? 1));
    el.playbackRate = speed;

    if (isPlaying && activeView === 'estudio' && !exportOpen) {
      if (Math.abs(el.currentTime - timeRef.current) > 0.14) {
        el.currentTime = Math.min(voiceover.duration, Math.max(0, timeRef.current));
      }
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isPlaying, activeView, voiceover, speed, exportOpen, audioConfig.voiceVolume]);

  useEffect(() => {
    return () => {
      voiceoverByDayRef.current.forEach((track) => {
        if (track.objectUrl) URL.revokeObjectURL(track.objectUrl);
      });
    };
  }, []);

  // Auto-preload the real silence-tightened ElevenLabs voiceover for Day 1 Cristiano
  const preloadedSeedRef = useRef(false);
  useEffect(() => {
    if (preloadedSeedRef.current || selectedDay?.id !== 'day_seed_cristiano') return;
    preloadedSeedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/assets/aistudio/cristiano_brian_sync.mp3?v=2');
        if (!res.ok || cancelled) return;
        const blob = await res.blob();
        if (cancelled) return;
        const file = new File([blob], 'cristiano_brian_57s.mp3', { type: 'audio/mpeg' });
        const buffer = await liveAudio.decodeAudioFile(file);
        if (cancelled) return;
        const peaks = extractWaveformPeaks(buffer, 140);
        const objectUrl = URL.createObjectURL(file);
        const track: VoiceoverTrack = {
          name: 'Brian · ElevenLabs sin silencios (57.5 s)',
          duration: buffer.duration,
          buffer,
          objectUrl,
          peaks,
          mimeType: 'audio/mpeg',
        };
        voiceoverByDayRef.current.set('day_seed_cristiano', track);
        if (selectedDayIdRef.current === 'day_seed_cristiano') {
          setVoiceover((prev) => prev || track);
        }
      } catch {
        // silent fallback if unavailable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedDay?.id]);

  // Spacebar shortcut inside Estudio 9:16
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isEditing || exportOpen || activeView !== 'estudio') return;
      if (e.code === 'Space') {
        e.preventDefault();
        liveAudio.unlock();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exportOpen, activeView]);

  const loadDayIntoStudioState = useCallback((day: CalendarDay, switchToStudio: boolean) => {
    setSelectedDayId(day.id);
    setProjectTitle(day.title);
    setStory(cloneStory(day.story));
    setVoiceover(voiceoverByDayRef.current.get(day.id) ?? null);
    setPaletteId(
      day.atmosphere === 'hollywood' ? 'ambar' : day.atmosphere === 'ciencia' ? 'hielo' : 'coral'
    );
    setRuntimeError(null);
    timeRef.current = 0;
    setCurrentTime(0);
    setResetSignal((n) => n + 1);
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.pause();
      voiceAudioElRef.current.currentTime = 0;
    }
    if (switchToStudio) {
      setActiveView('estudio');
      setIsPlaying(true);
      setRailOpenMobile(false);
    }
  }, []);

  const handleUpdateDay = useCallback(
    (dayId: string, patch: Partial<CalendarDay>) => {
      setMonthPlan((prev) => ({
        ...prev,
        days: prev.days.map((d) => (d.id === dayId ? { ...d, ...patch } : d)),
      }));
      if (patch.story && dayId === selectedDayId) {
        setStory(cloneStory(patch.story));
      }
    },
    [selectedDayId]
  );

  const handleUpdateAnalytics = useCallback((dayId: string, next: VideoAnalytics) => {
    setMonthPlan((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === dayId ? { ...d, analytics: next, updatedAt: Date.now() } : d
      ),
    }));
  }, []);

  const handleUpdateStatus = useCallback(
    (dayId: string, status: DayStatus) => {
      if (!dayId) return;
      setMonthPlan((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.id === dayId ? { ...d, status, updatedAt: Date.now() } : d
        ),
      }));
      showToast(`Estado actualizado a ${status}`);
    },
    [showToast]
  );

  const handleMoveDay = useCallback(
    (dayId: string, targetDay: number) => {
      setMonthPlan((prev) => {
        const maxDays = getDaysInMonth(prev.year, prev.month);
        const clamped = Math.max(1, Math.min(maxDays, Math.round(targetDay)));
        const source = prev.days.find((d) => d.id === dayId);
        if (!source || source.day === clamped) return prev;
        const occupant = prev.days.find((d) => d.day === clamped && d.id !== dayId);
        const shortMonth = getShortMonthLabel(prev.month);

        if (occupant) {
          showToast(
            `Intercambiado: "${source.title}" ↔ ${clamped} ${shortMonth} / "${occupant.title}" ↔ ${source.day} ${shortMonth}`
          );
        } else {
          showToast(`"${source.title}" movido al ${clamped} ${shortMonth}`);
        }

        const nextDays = prev.days.map((d) => {
          if (d.id === dayId) return { ...d, day: clamped, updatedAt: Date.now() };
          if (occupant && d.id === occupant.id) {
            return { ...d, day: source.day, updatedAt: Date.now() };
          }
          return d;
        });

        return { ...prev, days: nextDays };
      });
    },
    [showToast]
  );

  const handleChangeStory = useCallback(
    (nextStory: StorySettings) => {
      setStory(nextStory);
      if (selectedDayId) {
        setMonthPlan((prev) => ({
          ...prev,
          days: prev.days.map((d) =>
            d.id === selectedDayId
              ? {
                  ...d,
                  story: cloneStory(nextStory) || nextStory,
                  atmosphere: nextStory.atmosphere || d.atmosphere,
                  ghostColor: nextStory.ghostColor || d.ghostColor,
                  updatedAt: Date.now(),
                }
              : d
          ),
        }));
      }
    },
    [selectedDayId]
  );

  const handleImportSingleVideo = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const ep = parseSingleVideoJson(text);
        if (!ep) {
          showToast('El archivo JSON no tiene el formato de episodio Trazo9');
          return;
        }
        setMonthPlan((prev) => {
          const exists = prev.days.some((d) => d.id === ep.id);
          if (exists) {
            return {
              ...prev,
              days: prev.days.map((d) => (d.id === ep.id ? { ...d, ...ep, analytics: d.analytics } : d)),
            };
          }
          const used = new Set(prev.days.map((d) => d.day));
          const maxDays = getDaysInMonth(prev.year, prev.month);
          let target = Math.min(maxDays, Math.max(1, ep.day));
          while (used.has(target) && target <= maxDays) target++;
          if (target > maxDays) {
            target = 1;
            while (used.has(target) && target <= maxDays) target++;
          }
          const placed = { ...ep, day: target <= maxDays ? target : ep.day };
          return {
            ...prev,
            days: [...prev.days, placed].sort((a, b) => a.day - b.day),
          };
        });
        showToast(`Episodio "${ep.title}" sincronizado en el calendario`);
      } catch {
        showToast('No se pudo leer el archivo JSON del video');
      }
    },
    [showToast]
  );

  const handlePruneOldPublished = useCallback(() => {
    setMonthPlan((prev) => {
      const { nextPlan, removedCount } = pruneOldPublishedDays(prev);
      if (removedCount === 0) {
        showToast('No hay videos publicados antiguos para limpiar');
        return prev;
      }
      showToast(
        `${removedCount} video${removedCount === 1 ? '' : 's'} antiguo${removedCount === 1 ? '' : 's'} limpiado${removedCount === 1 ? '' : 's'} (ganadores intactos)`
      );
      return nextPlan;
    });
  }, [showToast]);

  // Local 0-quota silence tightening + exact syllable-weighted wordTimings alignment
  const handleUploadAndTrimAudio = async (file: File) => {
    setAudioTrimLoading(true);
    try {
      const rawBuffer = await liveAudio.decodeAudioFile(file);
      const trimmed = trimSilenceAndBuildWav(rawBuffer, {
        thresholdDb: -36,
        minSilenceSec: 0.24,
        marginSec: 0.055,
      });

      const activeDayId = selectedDay?.id;
      const oldTrack = activeDayId ? voiceoverByDayRef.current.get(activeDayId) : undefined;
      if (oldTrack?.objectUrl) URL.revokeObjectURL(oldTrack.objectUrl);

      const newTrack: VoiceoverTrack = {
        name: file.name,
        duration: trimmed.trimmedDuration,
        buffer: trimmed.buffer,
        objectUrl: trimmed.objectUrl,
        peaks: trimmed.peaks,
        mimeType: file.type || 'audio/mp3',
      };
      if (activeDayId) {
        voiceoverByDayRef.current.set(activeDayId, newTrack);
      }
      setVoiceover(newTrack);

      const currentStory = story || selectedDay?.story;
      if (currentStory) {
        const alignedScenes = alignScenesToAudioBuffer(currentStory.scenes, trimmed.buffer);
        const updatedStory: StorySettings = {
          ...currentStory,
          scenes: alignedScenes,
        };
        setStory(updatedStory);

        if (selectedDay) {
          setMonthPlan((prev) => ({
            ...prev,
            days: prev.days.map((d) =>
              d.id === selectedDay.id
                ? {
                    ...d,
                    status: d.status === 'publicado' ? 'publicado' : 'listo',
                    story: updatedStory,
                    audioMeta: {
                      name: file.name,
                      duration: trimmed.trimmedDuration,
                      trimmedSeconds: trimmed.trimmedSeconds,
                      syncedAt: Date.now(),
                    },
                    updatedAt: Date.now(),
                  }
                : d
            ),
          }));
        }
      }

      timeRef.current = 0;
      setCurrentTime(0);
      setResetSignal((n) => n + 1);

      const trimNote =
        trimmed.trimmedSeconds > 0
          ? `(-${trimmed.trimmedSeconds.toFixed(1)} s silencio)`
          : '(sin silencios largos)';
      showToast(`Audio sincronizado local ${trimNote} · 0 cuota IA`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo procesar el audio.');
    } finally {
      setAudioTrimLoading(false);
    }
  };

  const handleChangeMonth = (delta: number) => {
    setMonthPlan((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return {
        ...prev,
        year: nextDate.getFullYear(),
        month: nextDate.getMonth(),
        label: createMonthLabel(nextDate.getFullYear(), nextDate.getMonth()),
      };
    });
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(monthPlan, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trazo9_${monthPlan.year}_${monthPlan.month + 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado (incluye métricas y capturas)');
  };

  const handleImportBackup = async (file?: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as MonthPlan;
      if (!parsed || !Array.isArray(parsed.days)) throw new Error('Archivo inválido.');
      setMonthPlan(parsed);
      if (parsed.days[0]) loadDayIntoStudioState(parsed.days[0], false);
      showToast(`Respaldo importado (${parsed.days.length} días)`);
    } catch {
      showToast('El archivo JSON no es un respaldo válido de Trazo9');
    }
  };

  const handleScrub = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(duration, nextSec));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    if (voiceAudioElRef.current && voiceover) {
      voiceAudioElRef.current.currentTime = Math.min(voiceover.duration, clamped);
    }
    window.dispatchEvent(new CustomEvent('trazo9:scrub', { detail: clamped }));
  };

  const handleJumpToScene = (index: number) => {
    if (!story) return;
    let start = 0;
    for (let i = 0; i < Math.min(index, story.scenes.length); i++) {
      start += Math.max(0.8, Number(story.scenes[i].duration) || 3);
    }
    handleScrub(start + 0.15);
  };

  const navItems: { id: WorkspaceView; label: string; icon: React.ReactNode }[] = [
    { id: 'resumen', label: 'Resumen', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'calendario', label: 'Calendario', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'estudio', label: 'Estudio 9:16', icon: <Film className="w-3.5 h-3.5" /> },
    { id: 'analisis', label: 'Análisis', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#09090B] text-[#F4F4F5]">
      {voiceover && (
        <audio ref={voiceAudioElRef} src={voiceover.objectUrl} preload="auto" />
      )}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          handleImportBackup(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Top Navigation Bar (100% local · 0 AI quota) */}
      <header className="h-14 shrink-0 px-4 border-b border-[#232329] bg-[#0B0B0E] flex items-center justify-between gap-4">
        <div className="flex items-center gap-5 min-w-0">
          <button
            type="button"
            onClick={() => setActiveView('calendario')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-[#C8FF00] text-[#09090B] font-black text-sm flex items-center justify-center tracking-tighter">
              T9
            </span>
            <span className="text-sm font-extrabold text-white tracking-tight whitespace-nowrap hidden sm:inline">
              Trazo9
            </span>
          </button>

          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    if (item.id !== 'estudio') setIsPlaying(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D1D24] text-[#C8FF00]'
                      : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRailOpenMobile((v) => !v)}
            className="lg:hidden p-2 rounded-lg bg-[#16161B] border border-[#232329] text-[#E4E4E7]"
            title="Panel del día"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <span className="hidden xl:inline text-[11px] font-mono-code text-[#8E939E] tabular-nums whitespace-nowrap mr-1">
            {monthPlan.days.length} video{monthPlan.days.length === 1 ? '' : 's'} · IndexedDB local
          </span>

          <button
            type="button"
            onClick={handleExportBackup}
            title="Descargar respaldo JSON"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#16161B] hover:bg-[#222228] border border-[#232329] text-xs font-medium text-[#D4D4D8] whitespace-nowrap transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Respaldo
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            title="Importar respaldo JSON"
            className="hidden sm:flex p-1.5 rounded-lg bg-[#16161B] hover:bg-[#222228] border border-[#232329] text-[#D4D4D8] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeView === 'estudio') {
                setIsPlaying(false);
                setExportOpen(true);
              } else if (selectedDay) {
                loadDayIntoStudioState(selectedDay, true);
              }
            }}
            disabled={activeView !== 'estudio' && !selectedDay}
            className="px-3.5 py-1.5 rounded-lg bg-[#C8FF00] hover:bg-[#D8FF3D] text-[#09090B] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40"
          >
            {activeView === 'estudio' ? (
              <>
                <Download className="w-3.5 h-3.5" />
                Exportar MP4
              </>
            ) : (
              <>
                <Film className="w-3.5 h-3.5" />
                Ir a Estudio
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Split Layout: Persistent Left Creator Rail + Active View */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <div className="hidden lg:flex lg:w-[292px] xl:w-[312px] shrink-0 h-full min-h-0">
          <LeftCreatorRail
            activeView={activeView}
            selectedDay={selectedDay}
            voiceover={voiceover}
            audioTrimLoading={audioTrimLoading}
            onUpdateDay={handleUpdateDay}
            onUpdateStatus={handleUpdateStatus}
            onUploadAndTrimAudio={handleUploadAndTrimAudio}
            onRemoveVoiceover={() => {
              if (selectedDayId) {
                const existing = voiceoverByDayRef.current.get(selectedDayId);
                if (existing?.objectUrl) URL.revokeObjectURL(existing.objectUrl);
                voiceoverByDayRef.current.delete(selectedDayId);
              }
              setVoiceover(null);
              showToast('Audio quitado de la sesión');
            }}
            onOpenInStudio={(day) => loadDayIntoStudioState(day, true)}
            onOpenExport={() => {
              setIsPlaying(false);
              setExportOpen(true);
            }}
            onToast={showToast}
          />
        </div>

        {railOpenMobile && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/65 flex">
            <div className="w-[300px] max-w-[90vw] h-full shadow-2xl">
              <LeftCreatorRail
                activeView={activeView}
                selectedDay={selectedDay}
                voiceover={voiceover}
                audioTrimLoading={audioTrimLoading}
                onUpdateDay={handleUpdateDay}
                onUpdateStatus={handleUpdateStatus}
                onUploadAndTrimAudio={handleUploadAndTrimAudio}
                onRemoveVoiceover={() => {
                  if (selectedDayId) {
                    const existing = voiceoverByDayRef.current.get(selectedDayId);
                    if (existing?.objectUrl) URL.revokeObjectURL(existing.objectUrl);
                    voiceoverByDayRef.current.delete(selectedDayId);
                  }
                  setVoiceover(null);
                  showToast('Audio quitado de la sesión');
                }}
                onOpenInStudio={(day) => loadDayIntoStudioState(day, true)}
                onOpenExport={() => {
                  setRailOpenMobile(false);
                  setIsPlaying(false);
                  setExportOpen(true);
                }}
                onToast={showToast}
              />
            </div>
            <div className="flex-1" onClick={() => setRailOpenMobile(false)} />
          </div>
        )}

        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          {activeView === 'calendario' && (
            <CalendarView
              plan={monthPlan}
              selectedDayId={selectedDayId}
              onSelectDay={(day) => loadDayIntoStudioState(day, false)}
              onOpenInStudio={(day) => loadDayIntoStudioState(day, true)}
              onUpdateStatus={handleUpdateStatus}
              onUpdateDay={handleUpdateDay}
              onMoveDay={handleMoveDay}
              onChangeMonth={handleChangeMonth}
              onImportSingleVideo={handleImportSingleVideo}
              onToast={showToast}
            />
          )}

          {activeView === 'resumen' && (
            <ResumenView
              plan={monthPlan}
              onSelectAndOpenStudio={(day) => loadDayIntoStudioState(day, true)}
              onPruneOldPublished={handlePruneOldPublished}
            />
          )}

          {activeView === 'estudio' && (
            <EstudioView
              selectedDay={selectedDay}
              projectTitle={projectTitle}
              story={story}
              activeSceneIndex={activeSceneInfo?.index ?? 0}
              drawFn={compiled.fn}
              compileError={compiled.error}
              runtimeError={runtimeError}
              onRuntimeError={setRuntimeError}
              params={params}
              palette={palette}
              audioConfig={audioConfig}
              voiceover={voiceover}
              duration={duration}
              currentTime={currentTime}
              isPlaying={isPlaying}
              loop={loop}
              speed={speed}
              showSafeZone={showSafeZone}
              timeRef={timeRef}
              resetSignal={resetSignal}
              onTimeUpdate={setCurrentTime}
              onPlaybackEnd={() => setIsPlaying(false)}
              onTogglePlay={() => {
                liveAudio.unlock();
                if (!isPlaying && currentTime >= duration - 0.05) {
                  timeRef.current = 0;
                  setCurrentTime(0);
                  if (voiceAudioElRef.current) voiceAudioElRef.current.currentTime = 0;
                  setResetSignal((n) => n + 1);
                  setIsPlaying(true);
                  return;
                }
                setIsPlaying((prev) => !prev);
              }}
              onRestart={() => {
                timeRef.current = 0;
                setCurrentTime(0);
                if (voiceAudioElRef.current) voiceAudioElRef.current.currentTime = 0;
                setResetSignal((n) => n + 1);
                setIsPlaying(true);
              }}
              onToggleLoop={() => setLoop((v) => !v)}
              onCycleSpeed={() =>
                setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 1.5 : s === 1.5 ? 2 : 0.5))
              }
              onToggleMute={() => {
                liveAudio.unlock();
                setAudioConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
              }}
              onToggleSafeZone={() => setShowSafeZone((v) => !v)}
              onScrub={handleScrub}
              onJumpToScene={handleJumpToScene}
              onChangeStory={handleChangeStory}
              onOpenExport={() => {
                setIsPlaying(false);
                setExportOpen(true);
              }}
              onBackToCalendar={() => {
                setIsPlaying(false);
                setActiveView('calendario');
              }}
            />
          )}

          {activeView === 'analisis' && (
            <AnalisisView
              plan={monthPlan}
              days={monthPlan.days}
              selectedDayId={selectedDayId}
              onSelectDay={(day) => loadDayIntoStudioState(day, false)}
              onUpdateAnalytics={handleUpdateAnalytics}
              onOpenInStudio={(day) => loadDayIntoStudioState(day, true)}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#1C1C24] border border-[#C8FF00]/40 text-xs font-semibold text-white shadow-2xl pointer-events-none">
          {toast}
        </div>
      )}

      <ExportModal
        open={exportOpen}
        mode="story"
        story={story}
        voiceoverBuffer={voiceover?.buffer ?? null}
        youtubePack={youtubePack}
        defaultFilename={projectTitle}
        defaultDuration={duration}
        drawFn={compiled.fn}
        params={params}
        palette={palette}
        audioConfig={audioConfig}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}
