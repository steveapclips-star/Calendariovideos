import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';
import {
  CalendarDay,
  CineAtmosphereId,
  GhostColorId,
  ScriptToneId,
} from '../types/studio';
import { ATMOSPHERE_LABELS, GHOST_COLOR_LABELS } from '../data/calendarStorage';

interface GenerateMonthModalProps {
  open: boolean;
  existingDays: CalendarDay[];
  monthLabel: string;
  onBatchComplete: (newDays: CalendarDay[], topic: string, tone: ScriptToneId, atmosphere: CineAtmosphereId, ghostColor: GhostColorId, replaceAll: boolean) => void;
  onClose: () => void;
}

const TONE_OPTIONS: { id: ScriptToneId; label: string }[] = [
  { id: 'epico_fama', label: 'Épico y emotivo (Cristiano)' },
  { id: 'viral_curioso', label: 'Cercano e identificable' },
  { id: 'tenso_impactante', label: 'Tenso / montaña rusa' },
  { id: 'gracioso_absurdo', label: 'Humano / irónico' },
];

export const GenerateMonthModal: React.FC<GenerateMonthModalProps> = ({
  open,
  existingDays,
  monthLabel,
  onBatchComplete,
  onClose,
}) => {
  const [topic, setTopic] = useState(
    'Historias humanas reales de famosos con las que cualquiera se identifica'
  );
  const [tone, setTone] = useState<ScriptToneId>('epico_fama');
  const [atmosphere, setAtmosphere] = useState<CineAtmosphereId>('melancolico');
  const [ghostColor, setGhostColor] = useState<GhostColorId>('dorado');
  const [targetDuration, setTargetDuration] = useState(50);
  const [replaceAll, setReplaceAll] = useState(false);

  const [running, setRunning] = useState(false);
  const [currentBatch, setCurrentBatch] = useState(0); // 1, 2, 3
  const [totalBatches, setTotalBatches] = useState(3);
  const [createdCount, setCreatedCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!open) return null;

  const handleGenerate = async () => {
    setRunning(true);
    setErrorMsg(null);
    setDone(false);
    setCreatedCount(0);

    const startOffset = replaceAll ? 1 : Math.min(30, existingDays.length + 1);
    const remaining = replaceAll ? 30 : Math.max(0, 30 - existingDays.length);
    const batches: { startDay: number; count: number }[] = [];

    if (remaining <= 0) {
      // Regenerate full 30 days if already full
      batches.push({ startDay: 1, count: 10 }, { startDay: 11, count: 10 }, { startDay: 21, count: 10 });
    } else {
      let cur = startOffset;
      let left = remaining;
      while (left > 0) {
        const take = Math.min(10, left);
        batches.push({ startDay: cur, count: take });
        cur += take;
        left -= take;
      }
    }

    setTotalBatches(batches.length);
    const usedTitles = replaceAll ? [] : existingDays.map((d) => d.title);
    let replaceFirst = replaceAll || remaining <= 0;

    try {
      for (let i = 0; i < batches.length; i++) {
        setCurrentBatch(i + 1);
        const b = batches[i];
        const res = await fetch('/api/studio/calendar-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startDay: b.startDay,
            count: b.count,
            topic: topic.trim(),
            tone,
            atmosphere,
            ghostColor,
            targetDuration,
            usedTitles,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Error en el bloque ${i + 1}.`);
        }
        const batchDays: CalendarDay[] = Array.isArray(data.days) ? data.days : [];
        if (batchDays.length === 0) {
          throw new Error(`El bloque ${i + 1} llegó vacío. Intenta de nuevo.`);
        }
        batchDays.forEach((d) => usedTitles.push(d.title));
        onBatchComplete(batchDays, topic.trim(), tone, atmosphere, ghostColor, replaceFirst);
        replaceFirst = false;
        setCreatedCount((prev) => prev + batchDays.length);
      }
      setDone(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al generar el mes.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#121215] border border-[#27272F] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#232329] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Generar calendario · {monthLabel}</h2>
            <p className="text-xs text-[#8E939E] mt-0.5">
              3 bloques seguros de 10 días · guardado inmediato en localStorage
            </p>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8E939E] hover:text-white hover:bg-white/[0.06] disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#D4D4D8]">Enfoque o tema del mes</label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={running}
              rows={2}
              className="w-full rounded-xl bg-[#09090B] border border-[#232329] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#C8FF00]/60 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#D4D4D8]">Tono de guion</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ScriptToneId)}
                disabled={running}
                className="w-full rounded-xl bg-[#09090B] border border-[#232329] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#C8FF00]/60"
              >
                {TONE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#D4D4D8]">
                Duración objetivo · <span className="font-mono-code text-[#C8FF00] tabular-nums">{targetDuration} s</span>
              </label>
              <input
                type="range"
                min={42}
                max={58}
                step={2}
                value={targetDuration}
                disabled={running}
                onChange={(e) => setTargetDuration(Number(e.target.value))}
                className="studio-slider mt-2.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#D4D4D8]">Atmósfera base</label>
              <select
                value={atmosphere}
                onChange={(e) => setAtmosphere(e.target.value as CineAtmosphereId)}
                disabled={running}
                className="w-full rounded-xl bg-[#09090B] border border-[#232329] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#C8FF00]/60"
              >
                {(['melancolico', 'hollywood', 'ciencia', 'tension', 'amanecer'] as CineAtmosphereId[]).map((a) => (
                  <option key={a} value={a}>
                    {ATMOSPHERE_LABELS[a]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#D4D4D8]">Color fantasma</label>
              <select
                value={ghostColor}
                onChange={(e) => setGhostColor(e.target.value as GhostColorId)}
                disabled={running}
                className="w-full rounded-xl bg-[#09090B] border border-[#232329] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#C8FF00]/60"
              >
                {(['dorado', 'violeta', 'cian'] as GhostColorId[]).map((g) => (
                  <option key={g} value={g}>
                    {GHOST_COLOR_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {existingDays.length > 0 && existingDays.length < 30 && (
            <label className="flex items-center gap-2 text-xs text-[#A1A1AA] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={replaceAll}
                disabled={running}
                onChange={(e) => setReplaceAll(e.target.checked)}
                className="accent-[#C8FF00]"
              />
              Reemplazar también los {existingDays.length} días actuales (generar los 30 desde cero)
            </label>
          )}

          {running && (
            <div className="rounded-xl bg-[#09090B] border border-[#232329] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-white font-medium">
                  <Loader2 className="w-4 h-4 text-[#C8FF00] animate-spin" />
                  Generando bloque {currentBatch} de {totalBatches}…
                </span>
                <span className="font-mono-code text-[#C8FF00] tabular-nums">
                  {createdCount} guardados
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#1E1E24] overflow-hidden">
                <div
                  className="h-full bg-[#C8FF00] transition-all duration-300"
                  style={{ width: `${Math.round(((currentBatch - 0.3) / totalBatches) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-[#8E939E]">
                Cada día incluye guion ElevenLabs, 3 descripciones, 4–5 hashtags y escenas listas.
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2.5 flex items-start gap-2 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {done && (
            <div className="rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 px-3 py-2.5 flex items-center gap-2 text-xs text-[#4ADE80]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>¡Listo! {createdCount} días generados y guardados en tu navegador.</span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#232329] bg-[#0E0E12] flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={running}
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-white/[0.06] disabled:opacity-40"
          >
            {done ? 'Cerrar' : 'Cancelar'}
          </button>
          <button
            type="button"
            disabled={running}
            onClick={handleGenerate}
            className="px-4 py-2 rounded-lg bg-[#C8FF00] hover:bg-[#D8FF3D] text-[#09090B] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {done
              ? 'Generar otro lote'
              : replaceAll || existingDays.length >= 30 || existingDays.length === 0
              ? 'Generar 30 días'
              : `Completar ${30 - existingDays.length} días`}
          </button>
        </div>
      </div>
    </div>
  );
};
