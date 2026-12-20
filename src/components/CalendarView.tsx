import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Filter,
  GripVertical,
  Hash,
  MoveRight,
  Play,
  Search,
  Upload,
} from 'lucide-react';
import { CalendarDay, DayStatus, MonthPlan } from '../types/studio';
import {
  BACKDROP_PREVIEW,
  DAY_STATUS_META,
  getDaysInMonth,
  getShortMonthLabel,
  PILLAR_LABELS,
} from '../data/calendarStorage';

interface CalendarViewProps {
  plan: MonthPlan;
  selectedDayId: string | null;
  onSelectDay: (day: CalendarDay) => void;
  onOpenInStudio: (day: CalendarDay) => void;
  onUpdateStatus: (dayId: string, status: DayStatus) => void;
  onUpdateDay: (dayId: string, patch: Partial<CalendarDay>) => void;
  onMoveDay: (dayId: string, targetDay: number) => void;
  onChangeMonth: (delta: number) => void;
  onImportSingleVideo?: (file: File) => void;
  onToast: (msg: string) => void;
}

type CalendarMode = 'mes' | 'semana' | 'lista';
type DescVariant = 'short' | 'medium' | 'long';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  plan,
  selectedDayId,
  onSelectDay,
  onOpenInStudio,
  onUpdateStatus,
  onUpdateDay,
  onMoveDay,
  onChangeMonth,
  onImportSingleVideo,
  onToast,
}) => {
  const [mode, setMode] = useState<CalendarMode>('mes');
  const [statusFilter, setStatusFilter] = useState<DayStatus | 'todos'>('todos');
  const [query, setQuery] = useState('');
  const [dragDayId, setDragDayId] = useState<string | null>(null);
  const [dragOverNum, setDragOverNum] = useState<number | null>(null);
  const [descVariant, setDescVariant] = useState<DescVariant>('medium');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const singleImportRef = useRef<HTMLInputElement | null>(null);

  const now = new Date();
  const isCurrentMonth =
    plan.year === now.getFullYear() && plan.month === now.getMonth();
  const todayNum = isCurrentMonth ? now.getDate() : -1;

  const daysInMonth = useMemo(
    () => getDaysInMonth(plan.year, plan.month),
    [plan.year, plan.month]
  );
  const shortMonth = useMemo(() => getShortMonthLabel(plan.month), [plan.month]);

  const selectedDay = useMemo(
    () => plan.days.find((d) => d.id === selectedDayId) ?? plan.days[0] ?? null,
    [plan.days, selectedDayId]
  );

  const filteredDays = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...plan.days]
      .sort((a, b) => a.day - b.day)
      .filter((d) => {
        if (statusFilter !== 'todos' && d.status !== statusFilter) return false;
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.hook.toLowerCase().includes(q) ||
          d.descriptions.short.toLowerCase().includes(q) ||
          d.descriptions.medium.toLowerCase().includes(q) ||
          d.descriptions.long.toLowerCase().includes(q) ||
          (PILLAR_LABELS[d.pillar] || '').toLowerCase().includes(q)
        );
      });
  }, [plan.days, statusFilter, query]);

  const dayMap = useMemo(() => {
    const m = new Map<number, CalendarDay>();
    for (const d of filteredDays) m.set(d.day, d);
    return m;
  }, [filteredDays]);

  const stats = useMemo(() => {
    let publicado = 0;
    let listo = 0;
    let audio = 0;
    let idea = 0;
    for (const d of plan.days) {
      if (d.status === 'publicado') publicado++;
      else if (d.status === 'listo') listo++;
      else if (d.status === 'audio') audio++;
      else idea++;
    }
    return { publicado, listo, audio, idea };
  }, [plan.days]);

  // Real weekday offset for first day of active month (Monday = 0)
  const firstDayOffset = useMemo(() => {
    const jsDay = new Date(plan.year, plan.month, 1).getDay(); // 0=Sun..6=Sat
    return (jsDay + 6) % 7;
  }, [plan.year, plan.month]);

  const totalCells = useMemo(() => {
    const needed = firstDayOffset + daysInMonth;
    return Math.ceil(needed / 7) * 7;
  }, [firstDayOffset, daysInMonth]);

  // Smart Semana window: starts on the Monday of the selected video's week (or today's week)
  const weekSlots = useMemo(() => {
    const anchorDay = selectedDay?.day ?? (todayNum > 0 ? todayNum : 1);
    const anchorJsDay = new Date(plan.year, plan.month, anchorDay).getDay();
    const monOffset = (anchorJsDay + 6) % 7;
    const baseStart = anchorDay - monOffset + weekOffset * 7;
    return Array.from({ length: 7 }, (_, i) => {
      const dayNum = baseStart + i;
      return { dayNum, valid: dayNum >= 1 && dayNum <= daysInMonth, weekday: WEEKDAYS[i] };
    });
  }, [plan.year, plan.month, selectedDay?.day, todayNum, weekOffset, daysInMonth]);

  const handleDragStart = (e: React.DragEvent, day: CalendarDay) => {
    setDragDayId(day.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', day.id);
  };

  const handleDragEnd = () => {
    setDragDayId(null);
    setDragOverNum(null);
  };

  const handleDropOnDay = (e: React.DragEvent, targetDayNum: number) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || dragDayId;
    setDragDayId(null);
    setDragOverNum(null);
    if (!id || targetDayNum < 1 || targetDayNum > daysInMonth) return;
    onMoveDay(id, targetDayNum);
  };

  const handleCopy = (key: string, text: string, label: string) => {
    if (!text.trim()) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onToast(`${label} copiado`);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const activeDescText = selectedDay
    ? descVariant === 'short'
      ? selectedDay.descriptions.short
      : descVariant === 'long'
      ? selectedDay.descriptions.long
      : selectedDay.descriptions.medium
    : '';
  const tagsLine = selectedDay ? selectedDay.descriptions.hashtags.join(' ') : '';
  const fullDescCopy = activeDescText
    ? `${activeDescText}\n\n${tagsLine}`
    : tagsLine;

  const handleDescChange = (nextText: string) => {
    if (!selectedDay) return;
    onUpdateDay(selectedDay.id, {
      descriptions: {
        ...selectedDay.descriptions,
        [descVariant]: nextText,
      },
      updatedAt: Date.now(),
    });
  };

  const handleHashtagsChange = (raw: string) => {
    if (!selectedDay) return;
    const tags = raw
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    onUpdateDay(selectedDay.id, {
      descriptions: {
        ...selectedDay.descriptions,
        hashtags: tags,
      },
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#09090B] overflow-hidden">
      {/* Calendar Header Row */}
      <div className="shrink-0 px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-wrap">
          <h1 className="text-xl font-bold text-white tracking-tight whitespace-nowrap">
            Calendario
          </h1>
          <div className="flex items-center gap-1 rounded-lg bg-[#121215] border border-[#232329] px-1.5 py-1">
            <button
              type="button"
              onClick={() => {
                setWeekOffset(0);
                onChangeMonth(-1);
              }}
              className="p-1 rounded hover:bg-white/[0.06] text-[#9CA3AF] hover:text-white cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-semibold text-[#E4E4E7] whitespace-nowrap">
              {plan.label}
            </span>
            <button
              type="button"
              onClick={() => {
                setWeekOffset(0);
                onChangeMonth(1);
              }}
              className="p-1 rounded hover:bg-white/[0.06] text-[#9CA3AF] hover:text-white cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="hidden xl:inline text-xs text-[#8E939E] font-mono-code tabular-nums whitespace-nowrap">
            {plan.days.length} video{plan.days.length === 1 ? '' : 's'} · Arrastra para mover de día
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Segmented Mode */}
          <div className="flex items-center p-0.5 rounded-lg bg-[#121215] border border-[#232329]">
            {(
              [
                { id: 'mes', label: 'Mes' },
                { id: 'semana', label: 'Semana' },
                { id: 'lista', label: 'Lista' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  if (m.id === 'semana') setWeekOffset(0);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  mode === m.id ? 'bg-[#25252D] text-white' : 'text-[#8E939E] hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Filter select */}
          <div className="flex items-center gap-1.5 rounded-lg bg-[#121215] border border-[#232329] px-2.5 py-1.5">
            <Filter className="w-3.5 h-3.5 text-[#8E939E]" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DayStatus | 'todos')}
              className="bg-transparent text-xs text-[#E4E4E7] focus:outline-none cursor-pointer"
            >
              <option value="todos" className="bg-[#121215]">Todos</option>
              <option value="idea" className="bg-[#121215]">Idea ({stats.idea})</option>
              <option value="audio" className="bg-[#121215]">Audio ({stats.audio})</option>
              <option value="listo" className="bg-[#121215]">Listo ({stats.listo})</option>
              <option value="publicado" className="bg-[#121215]">Publicado ({stats.publicado})</option>
            </select>
          </div>

          {onImportSingleVideo && (
            <>
              <input
                ref={singleImportRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportSingleVideo(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => singleImportRef.current?.click()}
                title="Importar 1 episodio JSON creado en otra IA"
                className="px-2.5 py-1.5 rounded-lg bg-[#121215] hover:bg-[#1E1E26] border border-[#232329] text-xs font-medium text-[#E4E4E7] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-[#C8FF00]" />
                Importar video
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-5 space-y-4">
        {mode === 'lista' ? (
          <div className="space-y-3">
            <div className="relative max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#8E939E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar video, descripción o tema…"
                className="w-full rounded-lg bg-[#121215] border border-[#232329] pl-8 pr-3 py-1.5 text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-[#C8FF00]/60"
              />
            </div>

            <div className="rounded-xl border border-[#232329] overflow-x-auto bg-[#121215]">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[#232329] text-[11px] font-semibold text-[#8E939E]">
                    <th className="py-2.5 px-3 w-28">Fecha</th>
                    <th className="py-2.5 px-3">Título y descripción</th>
                    <th className="py-2.5 px-3 w-28">Estado</th>
                    <th className="py-2.5 px-3 w-20 text-right">Dur.</th>
                    <th className="py-2.5 px-3 w-24 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDays.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-[#8E939E]">
                        No hay videos que coincidan con el filtro.
                      </td>
                    </tr>
                  ) : (
                    filteredDays.map((d) => {
                      const meta = DAY_STATUS_META[d.status];
                      const active = d.id === selectedDay?.id;
                      return (
                        <tr
                          key={d.id}
                          onClick={() => onSelectDay(d)}
                          className={`border-b border-[#232329] last:border-b-0 cursor-pointer transition-colors ${
                            active ? 'bg-[#C8FF00]/[0.07]' : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <td
                            className="py-2.5 px-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-1">
                              <select
                                value={d.day}
                                onChange={(e) => onMoveDay(d.id, Number(e.target.value))}
                                aria-label={`Mover ${d.title} de día`}
                                className="rounded-md bg-[#0E0E12] border border-[#2A2A32] px-1.5 py-1 font-mono-code text-xs font-bold tabular-nums text-[#C8FF00] focus:outline-none focus:border-[#C8FF00] cursor-pointer"
                              >
                                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((n) => (
                                  <option key={n} value={n} className="bg-[#121215] text-white">
                                    {String(n).padStart(2, '0')} {shortMonth}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="text-xs font-semibold text-white line-clamp-1">{d.title}</p>
                            <p className="text-[11px] text-[#8E939E] line-clamp-2 mt-0.5 leading-snug">
                              {d.descriptions.medium || d.descriptions.short || d.hook}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const order: DayStatus[] = ['idea', 'audio', 'listo', 'publicado'];
                                const next = order[(order.indexOf(d.status) + 1) % order.length];
                                onUpdateStatus(d.id, next);
                              }}
                              className="px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap cursor-pointer"
                              style={{
                                backgroundColor: meta.bg,
                                borderColor: meta.border,
                                color: meta.color,
                              }}
                            >
                              {meta.label}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-code text-xs text-[#A1A1AA] tabular-nums whitespace-nowrap">
                            {(d.audioMeta?.duration ?? d.targetDuration).toFixed(1)}s
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenInStudio(d);
                              }}
                              className="px-2.5 py-1 rounded-md bg-[#222228] hover:bg-[#C8FF00] hover:text-[#09090B] text-[11px] font-semibold text-[#E4E4E7] whitespace-nowrap transition-colors cursor-pointer"
                            >
                              Estudio
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : mode === 'semana' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <CalendarDays className="w-3.5 h-3.5 text-[#C8FF00]" />
                <span>
                  Semana enfocada en <strong className="text-white">{selectedDay ? `${selectedDay.day} ${shortMonth}` : plan.label}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w - 1)}
                  className="p-1.5 rounded-lg bg-[#121215] border border-[#232329] text-[#9CA3AF] hover:text-white cursor-pointer"
                  aria-label="Semana anterior"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset(0)}
                  className="px-2.5 py-1 rounded-lg bg-[#121215] border border-[#232329] text-[11px] font-medium text-[#D4D4D8] hover:text-white cursor-pointer"
                >
                  Centrar
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w + 1)}
                  className="p-1.5 rounded-lg bg-[#121215] border border-[#232329] text-[#9CA3AF] hover:text-white cursor-pointer"
                  aria-label="Semana siguiente"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
              {weekSlots.map(({ dayNum, valid, weekday }) => {
                const d = valid ? dayMap.get(dayNum) : undefined;
                const active = Boolean(d && d.id === selectedDay?.id);
                const isToday = valid && dayNum === todayNum;
                const isDropTarget = valid && dragOverNum === dayNum;
                const bp = d ? BACKDROP_PREVIEW[d.backdrop] || BACKDROP_PREVIEW.estadio : null;
                const meta = d ? DAY_STATUS_META[d.status] : null;
                return (
                  <div
                    key={`${weekday}_${dayNum}`}
                    draggable={Boolean(d)}
                    onDragStart={(e) => d && handleDragStart(e, d)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => {
                      if (!valid) return;
                      e.preventDefault();
                      setDragOverNum(dayNum);
                    }}
                    onDragLeave={() => {
                      if (dragOverNum === dayNum) setDragOverNum(null);
                    }}
                    onDrop={(e) => valid && handleDropOnDay(e, dayNum)}
                    onClick={() => d && onSelectDay(d)}
                    onDoubleClick={() => d && onOpenInStudio(d)}
                    className={`rounded-xl border p-3 min-h-[210px] flex flex-col justify-between transition-all ${
                      !valid
                        ? 'bg-[#0C0C0F] opacity-40 border-dashed'
                        : d
                        ? 'cursor-grab active:cursor-grabbing bg-[#121215] hover:bg-[#17171C]'
                        : 'bg-[#0E0E11] border-dashed'
                    } ${dragDayId && d?.id === dragDayId ? 'opacity-45 scale-[0.98]' : ''}`}
                    style={{
                      borderColor: isDropTarget
                        ? '#C8FF00'
                        : active
                        ? '#C8FF00'
                        : isToday
                        ? 'rgba(200,255,0,0.45)'
                        : '#232329',
                      boxShadow: isDropTarget
                        ? '0 0 0 2px rgba(200,255,0,0.55)'
                        : active
                        ? '0 0 0 1px #C8FF00'
                        : undefined,
                    }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] text-[#8E939E] flex items-center gap-1">
                          {weekday}
                          {isToday && (
                            <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-[#C8FF00]/15 text-[#C8FF00]">
                              HOY
                            </span>
                          )}
                        </span>
                        <span
                          className={`font-mono-code text-xs font-bold tabular-nums ${
                            active || isToday ? 'text-[#C8FF00]' : 'text-white'
                          }`}
                        >
                          {valid ? `${dayNum}` : '—'}
                        </span>
                      </div>
                      {d && bp ? (
                        <>
                          <div
                            className="h-24 rounded-lg p-2 flex flex-col justify-end relative overflow-hidden group"
                            style={{ background: bp.gradient }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                            <GripVertical className="w-3.5 h-3.5 text-white/60 absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            <span className="relative text-[10px] font-medium text-white/85 truncate">
                              {bp.label}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-white line-clamp-2 leading-snug">
                            {d.title}
                          </p>
                        </>
                      ) : valid ? (
                        <p className="text-[11px] text-[#52525B] pt-4">
                          {dragDayId ? 'Suelta aquí para mover' : 'Libre'}
                        </p>
                      ) : null}
                    </div>
                    {d && meta && (
                      <div className="flex items-center justify-between pt-3">
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded border"
                          style={{ backgroundColor: meta.bg, borderColor: meta.border, color: meta.color }}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[10px] font-mono-code text-[#8E939E] tabular-nums">
                          {Math.round(d.audioMeta?.duration ?? d.targetDuration)}s
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Monthly 7-column dark grid */
          <div className="rounded-xl border border-[#232329] overflow-hidden bg-[#121215]">
            <div className="grid grid-cols-7 border-b border-[#232329] bg-[#16161B]">
              {WEEKDAYS.map((w) => (
                <div
                  key={w}
                  className="py-2 px-3 text-center text-[11px] font-semibold text-[#9CA3AF] border-r border-[#232329] last:border-r-0"
                >
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {Array.from({ length: totalCells }, (_, idx) => {
                const dayNum = idx - firstDayOffset + 1;
                const isValidDay = dayNum >= 1 && dayNum <= daysInMonth;
                const isToday = isValidDay && dayNum === todayNum;
                const d = isValidDay ? dayMap.get(dayNum) : undefined;
                const active = Boolean(d && d.id === selectedDay?.id);
                const isDropTarget = isValidDay && dragOverNum === dayNum;
                const bp = d ? BACKDROP_PREVIEW[d.backdrop] || BACKDROP_PREVIEW.estadio : null;
                const meta = d ? DAY_STATUS_META[d.status] : null;

                return (
                  <div
                    key={idx}
                    draggable={Boolean(d)}
                    onDragStart={(e) => d && handleDragStart(e, d)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => {
                      if (!isValidDay) return;
                      e.preventDefault();
                      setDragOverNum(dayNum);
                    }}
                    onDragLeave={() => {
                      if (dragOverNum === dayNum) setDragOverNum(null);
                    }}
                    onDrop={(e) => isValidDay && handleDropOnDay(e, dayNum)}
                    onClick={() => d && onSelectDay(d)}
                    onDoubleClick={() => d && onOpenInStudio(d)}
                    className={`min-h-[104px] p-2 border-r border-b border-[#232329] [&:nth-child(7n)]:border-r-0 flex flex-col justify-between transition-colors relative ${
                      !isValidDay
                        ? 'bg-[#0C0C0F]'
                        : d
                        ? 'bg-[#121215] hover:bg-[#17171C] cursor-grab active:cursor-grabbing'
                        : 'bg-[#0E0E11]'
                    } ${dragDayId && d?.id === dragDayId ? 'opacity-45' : ''}`}
                    style={
                      isDropTarget
                        ? {
                            boxShadow: 'inset 0 0 0 2px #C8FF00',
                            backgroundColor: 'rgba(200,255,0,0.08)',
                          }
                        : active
                        ? {
                            boxShadow: 'inset 0 0 0 1.5px #C8FF00',
                            backgroundColor: '#161811',
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono-code text-[11px] tabular-nums font-semibold flex items-center gap-1 ${
                          !isValidDay
                            ? 'text-[#3F3F46]'
                            : active || isToday
                            ? 'text-[#C8FF00]'
                            : d
                            ? 'text-[#E4E4E7]'
                            : 'text-[#52525B]'
                        }`}
                      >
                        {isValidDay ? dayNum : ''}
                        {isToday && (
                          <span className="text-[8px] font-bold px-1 rounded bg-[#C8FF00]/15 text-[#C8FF00] leading-tight">
                            HOY
                          </span>
                        )}
                      </span>
                      {d && meta && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] font-semibold"
                          style={{ color: meta.color }}
                        >
                          {d.status === 'publicado' && <Check className="w-2.5 h-2.5" />}
                          {meta.label}
                        </span>
                      )}
                    </div>

                    {d && bp ? (
                      <div className="mt-1.5 space-y-1.5">
                        <p className="text-[11px] font-semibold text-white leading-tight line-clamp-1 flex items-center gap-1">
                          <GripVertical className="w-3 h-3 text-[#71717A] shrink-0" />
                          <span className="truncate">{d.title}</span>
                        </p>
                        <div
                          className="h-10 rounded-md px-2 py-1 flex items-end justify-between relative overflow-hidden group"
                          style={{ background: bp.gradient }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                          <span className="relative text-[9px] text-white/80 font-medium truncate">
                            {bp.label}
                          </span>
                          <span className="relative text-[9px] font-mono-code text-white/85 tabular-nums flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            {Math.round(d.audioMeta?.duration ?? d.targetDuration)}s
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenInStudio(d);
                            }}
                            title="Abrir en Estudio 9:16"
                            className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <Play className="w-4 h-4 text-[#C8FF00] fill-current" />
                          </button>
                        </div>
                      </div>
                    ) : isValidDay ? (
                      <span
                        className={`text-[10px] mt-auto ${
                          isDropTarget ? 'text-[#C8FF00] font-semibold' : 'text-[#3F3F46]'
                        }`}
                      >
                        {isDropTarget ? 'Soltar aquí' : 'Libre'}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Video Card: Quick Move + Descripciones + Hashtags right inside Calendar */}
        {selectedDay && (
          <div className="rounded-xl border border-[#232329] bg-[#121215] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-lg border border-white/10 shrink-0 flex items-center justify-center font-mono-code text-xs font-black text-[#C8FF00]"
                  style={{
                    background:
                      (BACKDROP_PREVIEW[selectedDay.backdrop] || BACKDROP_PREVIEW.estadio).gradient,
                  }}
                >
                  {String(selectedDay.day).padStart(2, '0')}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {selectedDay.title}
                  </p>
                  <p className="text-[11px] text-[#8E939E] truncate">
                    Programado para el <span className="text-[#C8FF00] font-semibold">{selectedDay.day} de {plan.label}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Move day control */}
                <label className="flex items-center gap-1.5 rounded-lg bg-[#1A1A20] border border-[#2A2A32] px-2.5 py-1.5 text-xs text-[#D4D4D8]">
                  <MoveRight className="w-3.5 h-3.5 text-[#C8FF00]" />
                  <span className="whitespace-nowrap">Mover a:</span>
                  <select
                    value={selectedDay.day}
                    onChange={(e) => onMoveDay(selectedDay.id, Number(e.target.value))}
                    className="bg-transparent font-mono-code font-bold text-[#C8FF00] focus:outline-none cursor-pointer"
                  >
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((n) => {
                      const occupiedBy = plan.days.find(
                        (d) => d.day === n && d.id !== selectedDay.id
                      );
                      return (
                        <option key={n} value={n} className="bg-[#121215] text-white">
                          {n} {shortMonth}
                          {occupiedBy ? ` (${occupiedBy.title})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => onOpenInStudio(selectedDay)}
                  className="px-3 py-1.5 rounded-lg bg-[#C8FF00] hover:bg-[#D8FF3D] text-[#09090B] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Abrir en Estudio
                </button>
              </div>
            </div>

            {/* Descriptions + Hashtags editor right in calendar */}
            <div className="pt-2 border-t border-[#232329] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white">Descripciones del video</span>
                  <div className="flex items-center p-0.5 rounded-lg bg-[#09090B] border border-[#232329]">
                    {(
                      [
                        { id: 'short', label: 'Corta' },
                        { id: 'medium', label: 'Media' },
                        { id: 'long', label: 'Larga' },
                      ] as const
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setDescVariant(v.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          descVariant === v.id
                            ? 'bg-[#25252D] text-[#C8FF00]'
                            : 'text-[#8E939E] hover:text-white'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy('cal_desc_only', activeDescText, 'Descripción')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1F1F26] hover:bg-[#2A2A34] border border-[#2D2D36] text-[11px] font-medium text-[#E4E4E7] whitespace-nowrap cursor-pointer"
                  >
                    {copiedKey === 'cal_desc_only' ? (
                      <Check className="w-3 h-3 text-[#C8FF00]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    Copiar texto
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('cal_desc_full', fullDescCopy, 'Descripción + hashtags')
                    }
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#25252D] hover:bg-[#C8FF00] hover:text-[#09090B] text-[11px] font-semibold text-[#C8FF00] whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {copiedKey === 'cal_desc_full' ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    Copiar + #
                  </button>
                </div>
              </div>

              <textarea
                value={activeDescText}
                onChange={(e) => handleDescChange(e.target.value)}
                rows={3}
                className="w-full rounded-lg bg-[#09090B] border border-[#232329] px-3 py-2 text-xs text-[#E4E4E7] leading-relaxed resize-none focus:outline-none focus:border-[#C8FF00]/60"
                placeholder="Escribe o edita la descripción para YouTube, TikTok o Instagram..."
              />

              <div className="flex items-center gap-2 rounded-lg bg-[#09090B] border border-[#232329] px-2.5 py-1.5">
                <Hash className="w-3.5 h-3.5 text-[#C8FF00] shrink-0" />
                <input
                  type="text"
                  value={tagsLine}
                  onChange={(e) => handleHashtagsChange(e.target.value)}
                  className="w-full bg-transparent text-xs text-[#A3E635] focus:outline-none"
                  placeholder="#historiasreales #superacion #shorts"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
