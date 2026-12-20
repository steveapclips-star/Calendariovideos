import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, HardDrive, ShieldCheck, Trash2 } from 'lucide-react';
import { CalendarDay, MonthPlan } from '../types/studio';
import {
  BACKDROP_PREVIEW,
  DAY_STATUS_META,
} from '../data/calendarStorage';
import {
  computePublishingBuffer,
  getStorageUsageInfo,
  StorageUsageInfo,
} from '../lib/localDb';

interface ResumenViewProps {
  plan: MonthPlan;
  onSelectAndOpenStudio: (day: CalendarDay) => void;
  onPruneOldPublished?: () => void;
}

export const ResumenView: React.FC<ResumenViewProps> = ({
  plan,
  onSelectAndOpenStudio,
  onPruneOldPublished,
}) => {
  const [storage, setStorage] = useState<StorageUsageInfo>({
    usedMb: 0.1,
    quotaMb: 250,
    engine: 'IndexedDB',
  });

  useEffect(() => {
    let active = true;
    void getStorageUsageInfo(plan).then((info) => {
      if (active) setStorage(info);
    });
    return () => {
      active = false;
    };
  }, [plan]);

  const storagePct = Math.min(100, Math.max(2, Math.round((storage.usedMb / Math.max(1, storage.quotaMb)) * 100)));
  const buffer = useMemo(() => computePublishingBuffer(plan), [plan]);

  const metrics = useMemo(() => {
    const total = plan.days.length;
    const withAudio = plan.days.filter(
      (d) => d.status === 'listo' || d.status === 'publicado' || Boolean(d.audioMeta)
    ).length;
    const published = plan.days.filter((d) => d.status === 'publicado').length;
    const audioWait = plan.days.filter((d) => d.status === 'audio').length;
    const ideas = plan.days.filter((d) => d.status === 'idea').length;
    const avgDur =
      total > 0
        ? plan.days.reduce((acc, d) => acc + (d.audioMeta?.duration ?? d.targetDuration), 0) / total
        : 0;

    return { total, withAudio, published, audioWait, ideas, avgDur };
  }, [plan.days]);

  // Real duration curve across the days present locally
  const chartPoints = useMemo(() => {
    const sorted = [...plan.days].sort((a, b) => a.day - b.day);
    if (sorted.length === 0) return { path: '', dots: [] as { x: number; y: number; day: number; dur: number }[] };
    const W = 620;
    const H = 160;
    const padX = 24;
    const padY = 18;
    const maxDur = 62;
    const minDur = 36;
    const dots = sorted.map((d, idx) => {
      const x =
        sorted.length === 1
          ? W / 2
          : padX + (idx / (sorted.length - 1)) * (W - padX * 2);
      const dur = d.audioMeta?.duration ?? d.targetDuration;
      const ratio = Math.max(0, Math.min(1, (dur - minDur) / (maxDur - minDur)));
      const y = H - padY - ratio * (H - padY * 2);
      return { x, y, day: d.day, dur };
    });

    if (dots.length === 1) {
      return { path: `M ${dots[0].x - 30} ${dots[0].y} L ${dots[0].x + 30} ${dots[0].y}`, dots };
    }
    const path = dots
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    return { path, dots };
  }, [plan.days]);

  // Real donut breakdown by status
  const donutSegments = useMemo(() => {
    const total = Math.max(1, metrics.total);
    const readyOnly = Math.max(0, plan.days.filter((d) => d.status === 'listo').length);
    const items = [
      { label: 'Publicado', count: metrics.published, color: '#22C55E' },
      { label: 'Listo', count: readyOnly, color: '#38BDF8' },
      { label: 'Audio', count: metrics.audioWait, color: '#F59E0B' },
      { label: 'Idea', count: metrics.ideas, color: '#C8FF00' },
    ];
    const r = 42;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    return items.map((item) => {
      const len = (item.count / total) * circ;
      const seg = { ...item, len, offset, pct: Math.round((item.count / total) * 100) };
      offset += len;
      return seg;
    });
  }, [metrics, plan.days]);

  const recentDays = useMemo(
    () => [...plan.days].sort((a, b) => a.day - b.day).slice(0, 8),
    [plan.days]
  );

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[#09090B] px-5 py-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Resumen del mes</h1>
          <p className="text-xs text-[#8E939E] mt-0.5">
            {plan.label} · Guardado automático en {storage.engine} local · sin cuentas ni nube
          </p>
        </div>

        {onPruneOldPublished && (
          <button
            type="button"
            onClick={onPruneOldPublished}
            title="Limpia solo videos publicados antiguos; conserva ganadores y próximos 7 días"
            className="px-3 py-1.5 rounded-lg bg-[#121215] hover:bg-[#1E1E24] border border-[#232329] text-xs font-medium text-[#D4D4D8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-[#8E939E]" />
            Limpiar publicados viejos
          </button>
        )}
      </div>

      {/* 4 Real KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Colchón diario</span>
            <ShieldCheck className="w-4 h-4 text-[#C8FF00]" />
          </div>
          <p className="text-2xl font-bold text-white font-mono-code tabular-nums">
            {buffer.totalAhead} <span className="text-sm font-normal text-[#71717A]">/ 7 días</span>
          </p>
          <p className="text-[11px] text-[#A3E635] tabular-nums">
            {buffer.readyDays} listo{buffer.readyDays === 1 ? '' : 's'} · {buffer.audioDays} en audio
          </p>
        </div>

        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Días en calendario</span>
            <Calendar className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <p className="text-2xl font-bold text-white font-mono-code tabular-nums">
            {metrics.total} <span className="text-sm font-normal text-[#71717A]">videos</span>
          </p>
          <p className="text-[11px] text-[#8E939E] tabular-nums">
            {metrics.withAudio} con audio · {metrics.published} publicados
          </p>
        </div>

        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Duración promedio</span>
            <Clock className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="text-2xl font-bold text-white font-mono-code tabular-nums">
            {metrics.avgDur.toFixed(1)}s
          </p>
          <p className="text-[11px] text-[#8E939E]">Meta viral: 40–60 s sin silencios</p>
        </div>

        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8E939E]">
            <span>Espacio {storage.engine}</span>
            <HardDrive className="w-4 h-4 text-[#C8FF00]" />
          </div>
          <p className="text-2xl font-bold text-white font-mono-code tabular-nums">
            {storage.usedMb.toFixed(2)} <span className="text-sm font-normal text-[#71717A]">MB</span>
          </p>
          <div className="h-1.5 rounded-full bg-[#1E1E24] overflow-hidden">
            <div className="h-full bg-[#C8FF00]" style={{ width: `${storagePct}%` }} />
          </div>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        {/* Curve Chart */}
        <div className="xl:col-span-2 rounded-xl bg-[#121215] border border-[#232329] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Ritmo de duración del mes</h2>
              <p className="text-[11px] text-[#8E939E]">Segundos reales por día (rango ideal 40–60 s)</p>
            </div>
            <span className="text-[11px] font-mono-code text-[#C8FF00] tabular-nums">
              {metrics.total} videos
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 620 175" className="w-full h-44">
              {/* Target band guides */}
              <line x1="20" y1="30" x2="600" y2="30" stroke="#232329" strokeDasharray="4 4" />
              <line x1="20" y1="90" x2="600" y2="90" stroke="#232329" strokeDasharray="4 4" />
              <line x1="20" y1="150" x2="600" y2="150" stroke="#232329" />
              <text x="6" y="34" fill="#71717A" fontSize="9" fontFamily="JetBrains Mono">60s</text>
              <text x="6" y="94" fill="#71717A" fontSize="9" fontFamily="JetBrains Mono">50s</text>
              <text x="6" y="154" fill="#71717A" fontSize="9" fontFamily="JetBrains Mono">40s</text>

              {chartPoints.path && (
                <path
                  d={chartPoints.path}
                  fill="none"
                  stroke="#C8FF00"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {chartPoints.dots.map((pt) => (
                <g key={pt.day}>
                  <circle cx={pt.x} cy={pt.y} r="3.8" fill="#C8FF00" />
                  <circle cx={pt.x} cy={pt.y} r="6.5" fill="rgba(200,255,0,0.16)" />
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Status Donut Breakdown */}
        <div className="rounded-xl bg-[#121215] border border-[#232329] p-4 flex flex-col justify-between space-y-3">
          <div>
            <h2 className="text-sm font-bold text-white">Estado del contenido</h2>
            <p className="text-[11px] text-[#8E939E]">Distribución real de tus días guardados</p>
          </div>

          <div className="flex items-center justify-center gap-5 py-2">
            <svg width="112" height="112" viewBox="0 0 112 112" className="shrink-0 -rotate-90">
              <circle cx="56" cy="56" r="42" fill="none" stroke="#1E1E24" strokeWidth="14" />
              {donutSegments.map((seg) =>
                seg.count > 0 ? (
                  <circle
                    key={seg.label}
                    cx="56"
                    cy="56"
                    r="42"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={`${seg.len} ${2 * Math.PI * 42}`}
                    strokeDashoffset={-seg.offset}
                  />
                ) : null
              )}
            </svg>

            <div className="space-y-2 text-xs min-w-[110px]">
              {donutSegments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[#D4D4D8]">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                  <span className="font-mono-code text-[#8E939E] tabular-nums">{seg.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-[#8E939E] pt-1 border-t border-[#232329]">
            Renderizar MP4 y recortar silencios en local consume <span className="text-[#C8FF00] font-semibold">0 de cuota IA</span>.
          </div>
        </div>
      </div>

      {/* Upcoming Days Table */}
      <div className="rounded-xl bg-[#121215] border border-[#232329] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#232329] flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Próximos días del calendario</h2>
          <span className="text-[11px] text-[#8E939E] font-mono-code tabular-nums">
            {recentDays.length} mostrados
          </span>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#232329] text-[11px] font-semibold text-[#8E939E]">
              <th className="py-2.5 px-4 w-16">Día</th>
              <th className="py-2.5 px-4">Título</th>
              <th className="py-2.5 px-4 w-28">Estado</th>
              <th className="py-2.5 px-4 w-24 text-right">Duración</th>
              <th className="py-2.5 px-4 w-24 text-right">Abrir</th>
            </tr>
          </thead>
          <tbody>
            {recentDays.map((d) => {
              const meta = DAY_STATUS_META[d.status];
              const bp = BACKDROP_PREVIEW[d.backdrop] || BACKDROP_PREVIEW.estadio;
              return (
                <tr key={d.id} className="border-b border-[#232329] last:border-b-0 hover:bg-white/[0.03]">
                  <td className="py-2.5 px-4 font-mono-code text-xs font-bold text-[#C8FF00] tabular-nums">
                    {String(d.day).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-7 h-7 rounded-md shrink-0 border border-white/10"
                        style={{ background: bp.gradient }}
                      />
                      <span className="text-xs font-semibold text-white truncate">{d.title}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className="px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap"
                      style={{
                        backgroundColor: meta.bg,
                        borderColor: meta.border,
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-code text-xs text-[#A1A1AA] tabular-nums">
                    {(d.audioMeta?.duration ?? d.targetDuration).toFixed(1)}s
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectAndOpenStudio(d)}
                      className="px-2.5 py-1 rounded-md bg-[#222228] hover:bg-[#C8FF00] hover:text-[#09090B] text-[11px] font-semibold text-[#E4E4E7] whitespace-nowrap transition-colors"
                    >
                      Estudio
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
