import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  ClipboardPaste,
  ExternalLink,
  Eye,
  FileDown,
  ImagePlus,
  Link2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Square,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  AnalyticsVerdict,
  CalendarDay,
  MonthPlan,
  VideoAnalytics,
} from '../types/studio';
import {
  BACKDROP_PREVIEW,
  compressRetentionImage,
  createEmptyAnalytics,
} from '../data/calendarStorage';
import { getPaletteById } from '../data/palettes';
import { getTotalStoryDuration } from '../engine/storyRenderer';
import { sanitizePublishedUrl } from '../lib/urlSafety';
import { buildLearningsMarkdown } from '../lib/localDb';
import { StudioCanvas } from './StudioCanvas';

interface AnalisisViewProps {
  plan: MonthPlan;
  days: CalendarDay[];
  selectedDayId: string | null;
  onSelectDay: (day: CalendarDay) => void;
  onUpdateAnalytics: (dayId: string, next: VideoAnalytics) => void;
  onOpenInStudio: (day: CalendarDay) => void;
  onToast: (msg: string) => void;
}

type PlatformKey = 'youtube' | 'tiktok' | 'instagram';

const VERDICT_META: Record<
  AnalyticsVerdict,
  { label: string; color: string; bg: string; border: string }
> = {
  prueba: {
    label: 'En prueba',
    color: '#A1A1AA',
    bg: 'rgba(161,161,170,0.12)',
    border: 'rgba(161,161,170,0.28)',
  },
  repetir: {
    label: 'Repetir formato',
    color: '#C8FF00',
    bg: 'rgba(200,255,0,0.12)',
    border: 'rgba(200,255,0,0.40)',
  },
  descartar: {
    label: 'Descartar',
    color: '#F87171',
    bg: 'rgba(248,113,113,0.12)',
    border: 'rgba(248,113,113,0.35)',
  },
};

function parseNum(val: string): number | undefined {
  const cleaned = val.replace(/,/g, '').trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function fmtNum(n?: number): string {
  if (!n) return '0';
  return n.toLocaleString('es-ES');
}

interface RetentionBoxProps {
  label: string;
  accent: string;
  image?: string;
  onUpload: (file: File) => void;
  onRemove: () => void;
  onPreview: (src: string, title: string) => void;
}

const RetentionUploadBox: React.FC<RetentionBoxProps> = ({
  label,
  accent,
  image,
  onUpload,
  onRemove,
  onPreview,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          onUpload(file);
          return;
        }
      }
    }
  };

  return (
    <div
      tabIndex={0}
      onPaste={handlePaste}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f && f.type.startsWith('image/')) onUpload(f);
      }}
      className={`rounded-xl border p-2.5 transition-colors outline-none focus:ring-1 ${
        dragOver ? 'bg-white/[0.06]' : 'bg-[#0C0C0F]'
      }`}
      style={{
        borderColor: dragOver ? accent : '#232329',
        borderStyle: image ? 'solid' : 'dashed',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUpload(f);
          e.target.value = '';
        }}
      />

      {image ? (
        <div className="space-y-2">
          <div className="relative rounded-lg overflow-hidden border border-white/10 group">
            <img
              src={image}
              alt={`Captura de retención ${label}`}
              onClick={() => onPreview(image, `Retención · ${label}`)}
              className="w-full h-36 object-cover object-top cursor-zoom-in"
            />
            <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => onPreview(image, `Retención · ${label}`)}
                className="p-1.5 rounded-md bg-black/75 text-white hover:bg-black"
                title="Ampliar captura"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onRemove}
                className="p-1.5 rounded-md bg-black/75 text-red-400 hover:bg-black"
                title="Quitar captura"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] text-[#8E939E]">
            <span>Clic para ampliar</span>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-[#D4D4D8] hover:text-white underline cursor-pointer"
            >
              Cambiar
            </button>
          </div>
        </div>
      ) : (
        <div className="py-4 px-2 text-center space-y-2">
          <div className="w-8 h-8 rounded-lg bg-[#1A1A20] flex items-center justify-center mx-auto">
            <ImagePlus className="w-4 h-4" style={{ color: accent }} />
          </div>
          <p className="text-[11px] font-semibold text-[#E4E4E7]">Captura de retención</p>
          <p className="text-[10px] text-[#71717A] leading-snug">
            Arrastra aquí, sube archivo o enfoca y pega con <span className="font-mono-code text-[#A1A1AA]">Ctrl+V</span>
          </p>
          <div className="flex items-center justify-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-2.5 py-1 rounded-md bg-[#1F1F26] hover:bg-[#2A2A33] text-[10px] font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              Subir imagen
            </button>
            <span className="text-[10px] text-[#71717A] inline-flex items-center gap-0.5">
              <ClipboardPaste className="w-3 h-3" />
              Ctrl+V
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

interface NumFieldProps {
  label: string;
  value?: number;
  suffix?: string;
  placeholder?: string;
  onChange: (val?: number) => void;
}

const NumField: React.FC<NumFieldProps> = ({
  label,
  value,
  suffix,
  placeholder = '0',
  onChange,
}) => (
  <label className="space-y-1 block">
    <span className="text-[10px] font-medium text-[#9CA3AF] block truncate">{label}</span>
    <div className="relative">
      <input
        type="number"
        min={0}
        step="any"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(parseNum(e.target.value))}
        className="w-full rounded-lg bg-[#09090B] border border-[#232329] px-2.5 py-1.5 text-xs font-mono-code tabular-nums text-white placeholder-[#3F3F46] focus:outline-none focus:border-[#C8FF00]/60 pr-7"
      />
      {suffix && (
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-code text-[#71717A]">
          {suffix}
        </span>
      )}
    </div>
  </label>
);

interface LinkFieldProps {
  label: string;
  value?: string;
  placeholder: string;
  onChange: (val: string) => void;
}

const PublishedLinkField: React.FC<LinkFieldProps> = ({
  label,
  value,
  placeholder,
  onChange,
}) => {
  const safeHref = sanitizePublishedUrl(value);
  return (
    <label className="space-y-1 block">
      <span className="text-[10px] font-medium text-[#9CA3AF] flex items-center gap-1">
        <Link2 className="w-3 h-3" />
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        <input
          type="url"
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 rounded-lg bg-[#09090B] border border-[#232329] px-2.5 py-1.5 text-[11px] font-mono-code text-white placeholder-[#3F3F46] focus:outline-none focus:border-[#C8FF00]/60"
        />
        {safeHref && (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 px-2 py-1.5 rounded-lg bg-[#1F1F26] hover:bg-[#C8FF00] hover:text-[#09090B] border border-[#232329] text-[10px] font-semibold text-white inline-flex items-center gap-1 transition-colors"
            title="Abrir enlace publicado en pestaña nueva"
          >
            <ExternalLink className="w-3 h-3" />
            Abrir
          </a>
        )}
      </div>
    </label>
  );
};

export const AnalisisView: React.FC<AnalisisViewProps> = ({
  plan,
  days,
  selectedDayId,
  onSelectDay,
  onUpdateAnalytics,
  onOpenInStudio,
  onToast,
}) => {
  const [filter, setFilter] = useState<'todos' | 'con_datos' | 'repetir'>('todos');
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewReset, setPreviewReset] = useState(0);
  const [, setPreviewError] = useState<string | null>(null);
  const [viralChecks, setViralChecks] = useState<Record<string, boolean>>({});
  const previewTimeRef = useRef<number>(0);

  const handleExportLearningsMd = () => {
    const md = buildLearningsMarkdown(plan);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BITACORA_APRENDIZAJES.md';
    a.click();
    URL.revokeObjectURL(url);
    onToast('BITACORA_APRENDIZAJES.md descargado — guárdalo en biblia_trazo9/');
  };

  const toggleViralCheck = (key: string) => {
    setViralChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeDay = useMemo(
    () => days.find((d) => d.id === selectedDayId) ?? days[0] ?? null,
    [days, selectedDayId]
  );

  useEffect(() => {
    previewTimeRef.current = 0;
    setPreviewPlaying(false);
    setPreviewReset((n) => n + 1);
  }, [activeDay?.id]);

  const previewDuration = useMemo(() => {
    if (!activeDay?.story) return 50;
    return getTotalStoryDuration(activeDay.story);
  }, [activeDay?.story]);

  const previewPalette = useMemo(() => {
    const atmo = activeDay?.atmosphere;
    return getPaletteById(atmo === 'hollywood' ? 'ambar' : atmo === 'ciencia' ? 'hielo' : 'coral');
  }, [activeDay?.atmosphere]);

  const previewAudioConfig = useMemo(
    () => ({
      enabled: false,
      scale: 'menor' as const,
      timbre: 'cristal' as const,
      volume: 0,
      subtleBeat: false,
      bpm: 90,
      sfxEnabled: false,
      voiceVolume: 0,
      autoNarrate: false,
    }),
    []
  );

  const jumpPreviewScene = (idx: number) => {
    if (!activeDay?.story) return;
    let start = 0;
    for (let i = 0; i < Math.min(idx, activeDay.story.scenes.length); i++) {
      start += Math.max(0.8, Number(activeDay.story.scenes[i].duration) || 3);
    }
    const target = start + 0.2;
    previewTimeRef.current = target;
    window.dispatchEvent(new CustomEvent('trazo9:scrub', { detail: target }));
  };

  const getTotals = (d: CalendarDay) => {
    const a = d.analytics;
    const yt = a?.youtube.views ?? 0;
    const tt = a?.tiktok.views ?? 0;
    const ig = a?.instagram.views ?? 0;
    return { yt, tt, ig, sum: yt + tt + ig };
  };

  const summary = useMemo(() => {
    let totalViews = 0;
    let totalYt = 0;
    let totalTt = 0;
    let totalIg = 0;
    let repeatCount = 0;
    const avgWatchVals: number[] = [];

    for (const d of days) {
      const a = d.analytics;
      if (!a) continue;
      totalYt += a.youtube.views ?? 0;
      totalTt += a.tiktok.views ?? 0;
      totalIg += a.instagram.views ?? 0;
      if (a.verdict === 'repetir') repeatCount++;
      if (a.youtube.avgViewDurationSec) avgWatchVals.push(a.youtube.avgViewDurationSec);
      if (a.tiktok.avgWatchTimeSec) avgWatchVals.push(a.tiktok.avgWatchTimeSec);
      if (a.instagram.avgWatchTimeSec) avgWatchVals.push(a.instagram.avgWatchTimeSec);
    }

    totalViews = totalYt + totalTt + totalIg;
    const avgWatchSec =
      avgWatchVals.length > 0
        ? avgWatchVals.reduce((acc, v) => acc + v, 0) / avgWatchVals.length
        : 0;

    let bestPlatform = 'Sin datos';
    let bestColor = '#71717A';
    if (totalViews > 0) {
      const ranked = [
        { name: 'YouTube Shorts', val: totalYt, color: '#FF4D4D' },
        { name: 'TikTok', val: totalTt, color: '#22D3EE' },
        { name: 'Instagram Reels', val: totalIg, color: '#F472B6' },
      ].sort((a, b) => b.val - a.val);
      bestPlatform = ranked[0].name;
      bestColor = ranked[0].color;
    }

    return { totalViews, totalYt, totalTt, totalIg, repeatCount, avgWatchSec, bestPlatform, bestColor };
  }, [days]);

  const filteredDays = useMemo(() => {
    return days.filter((d) => {
      const totals = getTotals(d);
      if (filter === 'con_datos') return totals.sum > 0;
      if (filter === 'repetir') return d.analytics?.verdict === 'repetir';
      return true;
    });
  }, [days, filter]);

  const currentAnalytics = activeDay?.analytics || createEmptyAnalytics();

  const patchPlatform = <K extends PlatformKey>(
    platform: K,
    patch: Partial<VideoAnalytics[K]>
  ) => {
    if (!activeDay) return;
    const next: VideoAnalytics = {
      ...currentAnalytics,
      [platform]: {
        ...currentAnalytics[platform],
        ...patch,
      },
      updatedAt: Date.now(),
    };
    onUpdateAnalytics(activeDay.id, next);
  };

  const handleUploadRetention = async (platform: PlatformKey, file: File) => {
    try {
      const compressed = await compressRetentionImage(file);
      patchPlatform(platform, { retentionImage: compressed });
      onToast(`Captura guardada en ${platform === 'youtube' ? 'YouTube' : platform === 'tiktok' ? 'TikTok' : 'Instagram'}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo cargar la captura.');
    }
  };

  const maxViewsBar = Math.max(1, summary.totalYt, summary.totalTt, summary.totalIg);
  const activeTotals = activeDay ? getTotals(activeDay) : { yt: 0, tt: 0, ig: 0, sum: 0 };
  const activeVerdict = VERDICT_META[currentAnalytics.verdict || 'prueba'];

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[#09090B] px-5 py-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Análisis real</h1>
          <p className="text-xs text-[#8E939E] mt-0.5">
            Métricas oficiales de YouTube Shorts, TikTok Studio e Instagram Reels · 100% manual y local
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportLearningsMd}
            title="Descargar ranking y aprendizajes reales en Markdown para tus 3 IAs"
            className="px-3 py-1.5 rounded-lg bg-[#161A12] hover:bg-[#C8FF00] hover:text-[#09090B] border border-[#C8FF00]/40 text-xs font-semibold text-[#C8FF00] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            Exportar aprendizajes (.md)
          </button>

          <div className="flex items-center p-0.5 rounded-lg bg-[#121215] border border-[#232329]">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'con_datos', label: 'Con datos' },
              { id: 'repetir', label: 'Repetir' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                filter === f.id ? 'bg-[#25252D] text-white' : 'text-[#8E939E] hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
          </div>
        </div>
      </div>

      {/* 4 Real KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Vistas totales</span>
            <Eye className="w-4 h-4 text-[#C8FF00]" />
          </div>
          <p className="text-2xl font-bold text-white font-mono-code tabular-nums">
            {fmtNum(summary.totalViews)}
          </p>
          <p className="text-[11px] text-[#8E939E] tabular-nums">
            YT {fmtNum(summary.totalYt)} · TT {fmtNum(summary.totalTt)} · IG {fmtNum(summary.totalIg)}
          </p>
        </div>

        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Mejor plataforma</span>
            <Trophy className="w-4 h-4" style={{ color: summary.bestColor }} />
          </div>
          <p className="text-xl font-bold text-white truncate">{summary.bestPlatform}</p>
          <p className="text-[11px] text-[#8E939E]">Calculada solo con tus datos reales</p>
        </div>

        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Tiempo promedio visto</span>
            <TrendingUp className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <p className="text-2xl font-bold text-white font-mono-code tabular-nums">
            {summary.avgWatchSec > 0 ? `${summary.avgWatchSec.toFixed(1)}s` : '—'}
          </p>
          <p className="text-[11px] text-[#8E939E]">Promedio entre redes con datos</p>
        </div>

        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Para repetir formato</span>
            <Repeat className="w-4 h-4 text-[#C8FF00]" />
          </div>
          <p className="text-2xl font-bold text-white font-mono-code tabular-nums">
            {summary.repeatCount}
          </p>
          <p className="text-[11px] text-[#8E939E]">Videos ganadores marcados</p>
        </div>
      </div>

      {/* Main Split: Video List + Platform Bars */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        {/* Video Selector Table */}
        <div className="xl:col-span-2 rounded-xl bg-[#121215] border border-[#232329] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#232329] flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Tus videos registrados</h2>
            <span className="text-[11px] font-mono-code text-[#8E939E] tabular-nums">
              {filteredDays.length} video{filteredDays.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#232329] text-[11px] font-semibold text-[#8E939E]">
                  <th className="py-2.5 px-4">Video</th>
                  <th className="py-2.5 px-3 text-right text-[#FF4D4D]">YT</th>
                  <th className="py-2.5 px-3 text-right text-[#22D3EE]">TikTok</th>
                  <th className="py-2.5 px-3 text-right text-[#F472B6]">IG</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-4 text-right">Veredicto</th>
                </tr>
              </thead>
              <tbody>
                {filteredDays.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-[#8E939E]">
                      Ningún video coincide con este filtro todavía.
                    </td>
                  </tr>
                ) : (
                  filteredDays.map((d) => {
                    const t = getTotals(d);
                    const bp = BACKDROP_PREVIEW[d.backdrop] || BACKDROP_PREVIEW.estadio;
                    const v = VERDICT_META[d.analytics?.verdict || 'prueba'];
                    const isActive = activeDay?.id === d.id;
                    return (
                      <tr
                        key={d.id}
                        onClick={() => onSelectDay(d)}
                        className={`border-b border-[#232329] last:border-b-0 cursor-pointer transition-colors ${
                          isActive ? 'bg-[#C8FF00]/[0.07]' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-8 h-8 rounded-md shrink-0 border border-white/10"
                              style={{ background: bp.gradient }}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{d.title}</p>
                              <p className="text-[10px] text-[#8E939E] font-mono-code tabular-nums">
                                Día {String(d.day).padStart(2, '0')} · {Math.round(d.audioMeta?.duration ?? d.targetDuration)}s
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-code text-xs tabular-nums text-[#E4E4E7]">
                          {fmtNum(t.yt)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-code text-xs tabular-nums text-[#E4E4E7]">
                          {fmtNum(t.tt)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-code text-xs tabular-nums text-[#E4E4E7]">
                          {fmtNum(t.ig)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-code text-xs font-bold tabular-nums text-[#C8FF00]">
                          {fmtNum(t.sum)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <span
                            className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap"
                            style={{ backgroundColor: v.bg, borderColor: v.border, color: v.color }}
                          >
                            {v.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Platform Comparison Bars */}
        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Vistas por plataforma</h2>
              <p className="text-[11px] text-[#8E939E]">Comparativa real acumulada</p>
            </div>
            <BarChart3 className="w-4 h-4 text-[#C8FF00]" />
          </div>

          <div className="space-y-3">
            {[
              { label: 'YouTube Shorts', val: summary.totalYt, color: '#FF4D4D' },
              { label: 'TikTok', val: summary.totalTt, color: '#22D3EE' },
              { label: 'Instagram Reels', val: summary.totalIg, color: '#F472B6' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#D4D4D8] font-medium">{row.label}</span>
                  <span className="font-mono-code tabular-nums text-white font-semibold">
                    {fmtNum(row.val)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#1E1E24] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${summary.totalViews > 0 ? Math.max(4, Math.round((row.val / maxViewsBar) * 100)) : 0}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#8E939E] border-t border-[#232329] pt-2.5">
            Total acumulado:{' '}
            <span className="font-mono-code text-[#C8FF00] font-semibold tabular-nums">
              {fmtNum(summary.totalViews)} vistas
            </span>
          </p>
        </div>
      </div>

      {/* Selected Video Full Official Metrics Editor (3 Platforms) */}
      {activeDay && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Día {activeDay.day} · {activeDay.title}</span>
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded border"
                  style={{
                    backgroundColor: activeVerdict.bg,
                    borderColor: activeVerdict.border,
                    color: activeVerdict.color,
                  }}
                >
                  {fmtNum(activeTotals.sum)} vistas totales
                </span>
              </h2>
              <p className="text-xs text-[#8E939E]">
                Vista previa en vivo + enlaces reales publicados · las capturas de retención quedan solo en este navegador
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenInStudio(activeDay)}
              className="px-3 py-1.5 rounded-lg bg-[#1A1A20] hover:bg-[#C8FF00] hover:text-[#09090B] border border-[#232329] text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Abrir en Estudio
            </button>
          </div>

          {/* Live 9:16 Preview + Published Summary Row (0 MB in Supabase) */}
          <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 grid grid-cols-1 md:grid-cols-[210px_1fr] gap-4 items-start">
            <div className="space-y-2">
              <div className="h-[340px] w-full rounded-xl overflow-hidden bg-[#09090B] border border-[#232329]">
                <StudioCanvas
                  mode="story"
                  story={activeDay.story}
                  drawFn={null}
                  compileError={null}
                  runtimeError={null}
                  onRuntimeError={setPreviewError}
                  params={{}}
                  palette={previewPalette}
                  audioConfig={previewAudioConfig}
                  duration={previewDuration}
                  isPlaying={previewPlaying}
                  loop
                  speed={1}
                  showSafeZone={false}
                  timeRef={previewTimeRef}
                  resetSignal={previewReset}
                  onTimeUpdate={() => {}}
                  onPlaybackEnd={() => setPreviewPlaying(false)}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewPlaying((v) => !v)}
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#C8FF00] hover:bg-[#D8FF3D] text-[#09090B] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {previewPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  {previewPlaying ? 'Pausar' : 'Ver 9:16'}
                </button>
                <span className="text-[10px] font-mono-code text-[#8E939E] tabular-nums whitespace-nowrap">
                  {previewDuration.toFixed(1)}s
                </span>
              </div>
            </div>

            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232329] pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-white">Vista previa en vivo del video</h3>
                  <p className="text-[11px] text-[#8E939E]">
                    Se renderiza desde código en tu navegador · cero subidas pesadas
                  </p>
                </div>
                {activeDay.scenePackId && activeDay.scenePackId !== 'clasico' && (
                  <span className="text-[10px] font-mono-code uppercase tracking-wide px-2 py-0.5 rounded bg-[#C8FF00]/10 border border-[#C8FF00]/35 text-[#C8FF00]">
                    Pack {activeDay.scenePackId}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-medium text-[#9CA3AF] block">
                  Saltar a escena ({activeDay.story.scenes.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeDay.story.scenes.map((sc, idx) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => jumpPreviewScene(idx)}
                      className="px-2 py-1 rounded-md bg-[#09090B] hover:bg-[#1E1E26] border border-[#232329] text-[10px] font-mono-code text-[#D4D4D8] cursor-pointer"
                      title={sc.headline.replace(/\*/g, '')}
                    >
                      E{idx + 1} · {(BACKDROP_PREVIEW[sc.backdrop]?.label || sc.backdrop)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <PublishedLinkField
                  label="Link YouTube Short"
                  value={currentAnalytics.youtube.url}
                  placeholder="https://youtube.com/shorts/..."
                  onChange={(val) => patchPlatform('youtube', { url: val })}
                />
                <PublishedLinkField
                  label="Link TikTok"
                  value={currentAnalytics.tiktok.url}
                  placeholder="https://www.tiktok.com/@.../video/..."
                  onChange={(val) => patchPlatform('tiktok', { url: val })}
                />
                <PublishedLinkField
                  label="Link Instagram Reel"
                  value={currentAnalytics.instagram.url}
                  placeholder="https://www.instagram.com/reel/..."
                  onChange={(val) => patchPlatform('instagram', { url: val })}
                />
              </div>

              {/* 5-point viral self-check (honest manual toggle, no fake scores) */}
              <div className="pt-2 border-t border-[#232329] space-y-1.5">
                <span className="text-[10px] font-medium text-[#9CA3AF] block">
                  Chequeo rápido de viralidad antes de subir
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {[
                    { id: 'hook', label: 'Gancho brutal en 1.5 s' },
                    { id: 'loop', label: 'Pregunta abierta hasta el final' },
                    { id: 'visual', label: 'Escenario nuevo cada 3.5–5 s' },
                    { id: 'audio', label: 'Voz natural sin silencios' },
                    { id: 'cta', label: 'Cierre íntimo (sin pedir likes)' },
                  ].map((item) => {
                    const ckKey = `${activeDay.id}_${item.id}`;
                    const done = Boolean(viralChecks[ckKey]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleViralCheck(ckKey)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] text-left cursor-pointer transition-colors ${
                          done
                            ? 'bg-[#C8FF00]/10 border-[#C8FF00]/40 text-white'
                            : 'bg-[#09090B] border-[#232329] text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {done ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#C8FF00] shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[10px] text-[#71717A]">
                Solo se aceptan enlaces seguros <span className="font-mono-code">https://</span>. Todo se guarda en tu navegador (IndexedDB).
              </p>
            </div>
          </div>

          {/* 3 Official Platform Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            {/* 1. YouTube Shorts */}
            <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#232329] pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-white">YouTube Shorts</h3>
                  <p className="text-[10px] text-[#8E939E]">YouTube Studio → Analytics</p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF4D4D]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <NumField
                  label="Vistas"
                  value={currentAnalytics.youtube.views}
                  onChange={(v) => patchPlatform('youtube', { views: v })}
                />
                <NumField
                  label="Se quedaron viendo"
                  suffix="%"
                  value={currentAnalytics.youtube.stayedToWatchPct}
                  onChange={(v) => patchPlatform('youtube', { stayedToWatchPct: v })}
                />
                <NumField
                  label="Duración prom. vista"
                  suffix="s"
                  value={currentAnalytics.youtube.avgViewDurationSec}
                  onChange={(v) => patchPlatform('youtube', { avgViewDurationSec: v })}
                />
                <NumField
                  label="% promedio visto"
                  suffix="%"
                  value={currentAnalytics.youtube.avgPercentViewed}
                  onChange={(v) => patchPlatform('youtube', { avgPercentViewed: v })}
                />
                <NumField
                  label="Likes"
                  value={currentAnalytics.youtube.likes}
                  onChange={(v) => patchPlatform('youtube', { likes: v })}
                />
                <NumField
                  label="Comentarios"
                  value={currentAnalytics.youtube.comments}
                  onChange={(v) => patchPlatform('youtube', { comments: v })}
                />
              </div>

              <NumField
                label="Suscriptores ganados"
                value={currentAnalytics.youtube.subsGained}
                onChange={(v) => patchPlatform('youtube', { subsGained: v })}
              />

              <RetentionUploadBox
                label="YouTube Shorts"
                accent="#FF4D4D"
                image={currentAnalytics.youtube.retentionImage}
                onUpload={(f) => handleUploadRetention('youtube', f)}
                onRemove={() => patchPlatform('youtube', { retentionImage: undefined })}
                onPreview={(src, title) => setLightbox({ src, title })}
              />
            </div>

            {/* 2. TikTok Studio */}
            <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#232329] pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-white">TikTok</h3>
                  <p className="text-[10px] text-[#8E939E]">TikTok Studio → Análisis</p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-[#22D3EE]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <NumField
                  label="Vistas"
                  value={currentAnalytics.tiktok.views}
                  onChange={(v) => patchPlatform('tiktok', { views: v })}
                />
                <NumField
                  label="Video completo"
                  suffix="%"
                  value={currentAnalytics.tiktok.fullVideoPct}
                  onChange={(v) => patchPlatform('tiktok', { fullVideoPct: v })}
                />
                <NumField
                  label="Tiempo prom. visto"
                  suffix="s"
                  value={currentAnalytics.tiktok.avgWatchTimeSec}
                  onChange={(v) => patchPlatform('tiktok', { avgWatchTimeSec: v })}
                />
                <label className="space-y-1 block">
                  <span className="text-[10px] font-medium text-[#9CA3AF] block truncate">
                    Tiempo total reprod.
                  </span>
                  <input
                    type="text"
                    value={currentAnalytics.tiktok.totalPlayTime ?? ''}
                    placeholder="ej. 14h 20m"
                    onChange={(e) => patchPlatform('tiktok', { totalPlayTime: e.target.value })}
                    className="w-full rounded-lg bg-[#09090B] border border-[#232329] px-2.5 py-1.5 text-xs font-mono-code text-white placeholder-[#3F3F46] focus:outline-none focus:border-[#C8FF00]/60"
                  />
                </label>
                <NumField
                  label="Likes"
                  value={currentAnalytics.tiktok.likes}
                  onChange={(v) => patchPlatform('tiktok', { likes: v })}
                />
                <NumField
                  label="Comentarios"
                  value={currentAnalytics.tiktok.comments}
                  onChange={(v) => patchPlatform('tiktok', { comments: v })}
                />
                <NumField
                  label="Guardados"
                  value={currentAnalytics.tiktok.saves}
                  onChange={(v) => patchPlatform('tiktok', { saves: v })}
                />
                <NumField
                  label="Compartidos"
                  value={currentAnalytics.tiktok.shares}
                  onChange={(v) => patchPlatform('tiktok', { shares: v })}
                />
              </div>

              <NumField
                label="Nuevos seguidores"
                value={currentAnalytics.tiktok.newFollowers}
                onChange={(v) => patchPlatform('tiktok', { newFollowers: v })}
              />

              <RetentionUploadBox
                label="TikTok"
                accent="#22D3EE"
                image={currentAnalytics.tiktok.retentionImage}
                onUpload={(f) => handleUploadRetention('tiktok', f)}
                onRemove={() => patchPlatform('tiktok', { retentionImage: undefined })}
                onPreview={(src, title) => setLightbox({ src, title })}
              />
            </div>

            {/* 3. Instagram Reels Insights */}
            <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#232329] pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-white">Instagram Reels</h3>
                  <p className="text-[10px] text-[#8E939E]">Panel profesional → Insights</p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-[#F472B6]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <NumField
                  label="Vistas (incl. replays)"
                  value={currentAnalytics.instagram.views}
                  onChange={(v) => patchPlatform('instagram', { views: v })}
                />
                <NumField
                  label="Skip rate (3 s)"
                  suffix="%"
                  value={currentAnalytics.instagram.skipRatePct}
                  onChange={(v) => patchPlatform('instagram', { skipRatePct: v })}
                />
                <NumField
                  label="Tiempo prom. visto"
                  suffix="s"
                  value={currentAnalytics.instagram.avgWatchTimeSec}
                  onChange={(v) => patchPlatform('instagram', { avgWatchTimeSec: v })}
                />
                <label className="space-y-1 block">
                  <span className="text-[10px] font-medium text-[#9CA3AF] block truncate">
                    Tiempo total reprod.
                  </span>
                  <input
                    type="text"
                    value={currentAnalytics.instagram.totalWatchTime ?? ''}
                    placeholder="ej. 8h 15m"
                    onChange={(e) => patchPlatform('instagram', { totalWatchTime: e.target.value })}
                    className="w-full rounded-lg bg-[#09090B] border border-[#232329] px-2.5 py-1.5 text-xs font-mono-code text-white placeholder-[#3F3F46] focus:outline-none focus:border-[#C8FF00]/60"
                  />
                </label>
                <NumField
                  label="Likes"
                  value={currentAnalytics.instagram.likes}
                  onChange={(v) => patchPlatform('instagram', { likes: v })}
                />
                <NumField
                  label="Comentarios"
                  value={currentAnalytics.instagram.comments}
                  onChange={(v) => patchPlatform('instagram', { comments: v })}
                />
                <NumField
                  label="Guardados"
                  value={currentAnalytics.instagram.saves}
                  onChange={(v) => patchPlatform('instagram', { saves: v })}
                />
                <NumField
                  label="Compartidos / Envíos"
                  value={currentAnalytics.instagram.shares}
                  onChange={(v) => patchPlatform('instagram', { shares: v })}
                />
              </div>

              <NumField
                label="Seguidores ganados"
                value={currentAnalytics.instagram.followers}
                onChange={(v) => patchPlatform('instagram', { followers: v })}
              />

              <RetentionUploadBox
                label="Instagram Reels"
                accent="#F472B6"
                image={currentAnalytics.instagram.retentionImage}
                onUpload={(f) => handleUploadRetention('instagram', f)}
                onRemove={() => patchPlatform('instagram', { retentionImage: undefined })}
                onPreview={(src, title) => setLightbox({ src, title })}
              />
            </div>
          </div>

          {/* Verdict & Learning Notes */}
          <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-white">Veredicto del video</span>
              <div className="flex flex-wrap gap-1.5">
                {(['prueba', 'repetir', 'descartar'] as AnalyticsVerdict[]).map((v) => {
                  const meta = VERDICT_META[v];
                  const active = currentAnalytics.verdict === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() =>
                        onUpdateAnalytics(activeDay.id, {
                          ...currentAnalytics,
                          verdict: v,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? meta.bg : '#09090B',
                        borderColor: active ? meta.border : '#232329',
                        color: active ? meta.color : '#8E939E',
                      }}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-white">
                Notas y aprendizaje (¿qué funcionó o qué cambiar?)
              </label>
              <textarea
                rows={2}
                value={currentAnalytics.notes}
                onChange={(e) =>
                  onUpdateAnalytics(activeDay.id, {
                    ...currentAnalytics,
                    notes: e.target.value,
                    updatedAt: Date.now(),
                  })
                }
                placeholder="Ej. El gancho de los 12 años sostuvo el 72% en YouTube; repetir estructura de infancia."
                className="w-full rounded-xl bg-[#09090B] border border-[#232329] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-[#C8FF00]/60 resize-none"
              />
            </div>
          </div>
        </section>
      )}

      {/* Fullscreen Retention Screenshot Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full rounded-2xl bg-[#121215] border border-[#27272F] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-[#232329] flex items-center justify-between">
              <span className="text-sm font-bold text-white">{lightbox.title}</span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#09090B] flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={lightbox.src}
                alt={lightbox.title}
                className="max-w-full max-h-[76vh] rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
