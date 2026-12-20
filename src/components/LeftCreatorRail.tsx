import React, { useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  FileAudio,
  Film,
  Hash,
  Loader2,
  Lock,
  Monitor,
  Play,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CalendarDay,
  CineAtmosphereId,
  DayStatus,
  GhostColorId,
  VoiceoverTrack,
  WorkspaceView,
} from '../types/studio';
import {
  ATMOSPHERE_LABELS,
  BACKDROP_PREVIEW,
  countWords,
  DAY_STATUS_META,
  GHOST_COLOR_LABELS,
  PILLAR_LABELS,
} from '../data/calendarStorage';

type RailTab = 'guion' | 'audio' | 'estilo';
type DescVariant = 'short' | 'medium' | 'long';

interface LeftCreatorRailProps {
  activeView: WorkspaceView;
  selectedDay: CalendarDay | null;
  voiceover: VoiceoverTrack | null;
  audioTrimLoading: boolean;
  onUpdateDay: (dayId: string, patch: Partial<CalendarDay>) => void;
  onUpdateStatus: (dayId: string, status: DayStatus) => void;
  onUploadAndTrimAudio: (file: File) => void;
  onRemoveVoiceover: () => void;
  onOpenInStudio: (day: CalendarDay) => void;
  onOpenExport: () => void;
  onToast: (msg: string) => void;
}

export const LeftCreatorRail: React.FC<LeftCreatorRailProps> = ({
  activeView,
  selectedDay,
  voiceover,
  audioTrimLoading,
  onUpdateDay,
  onUpdateStatus,
  onUploadAndTrimAudio,
  onRemoveVoiceover,
  onOpenInStudio,
  onOpenExport,
  onToast,
}) => {
  const [tab, setTab] = useState<RailTab>('guion');
  const [descVariant, setDescVariant] = useState<DescVariant>('medium');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopy = (key: string, text: string, label: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onToast(`${label} copiado`);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const wordCount = selectedDay ? countWords(selectedDay.script) : 0;
  const estDuration = selectedDay
    ? voiceover?.duration ?? selectedDay.audioMeta?.duration ?? selectedDay.targetDuration
    : 50;

  const previewMeta = selectedDay
    ? BACKDROP_PREVIEW[selectedDay.backdrop] || BACKDROP_PREVIEW.estadio
    : BACKDROP_PREVIEW.estadio;

  const activeDescText = selectedDay
    ? descVariant === 'short'
      ? selectedDay.descriptions.short
      : descVariant === 'long'
      ? selectedDay.descriptions.long
      : selectedDay.descriptions.medium
    : '';

  const tagsLine = selectedDay ? selectedDay.descriptions.hashtags.join(' ') : '';
  const fullDescCopy = activeDescText ? `${activeDescText}\n\n${tagsLine}` : tagsLine;

  const handleFilePicked = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|webm)$/i.test(file.name)) {
      onToast('Sube un archivo MP3, WAV o M4A válido');
      return;
    }
    onUploadAndTrimAudio(file);
  };

  const primaryCtaAction = () => {
    if (activeView === 'estudio') {
      onOpenExport();
      return;
    }
    if (selectedDay) {
      onOpenInStudio(selectedDay);
    }
  };

  const primaryCtaLabel =
    activeView === 'estudio'
      ? 'Exportar MP4 1080p'
      : selectedDay
      ? `Abrir Día ${selectedDay.day} en Estudio`
      : 'Sin video seleccionado';

  return (
    <aside className="w-full h-full min-h-0 flex flex-col bg-[#121215] border-r border-[#232329]">
      {/* Rail Header Switcher */}
      <div className="p-3 pb-2 shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#09090B] border border-[#232329]">
          {(
            [
              { id: 'guion', label: 'Guion' },
              { id: 'audio', label: 'Audio' },
              { id: 'estilo', label: 'Estilo' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`py-1.5 px-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                tab === item.id
                  ? 'bg-[#222228] text-white'
                  : 'text-[#8E939E] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-3 space-y-3">
        {/* Context Hero Card (mirrors reference Muse Video card) */}
        {selectedDay ? (
          <div className="rounded-xl overflow-hidden border border-[#232329] bg-[#17171C]">
            <div
              className="relative h-24 px-3.5 py-3 flex flex-col justify-between"
              style={{ background: previewMeta.gradient }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9,9,11,0.18) 0%, rgba(9,9,11,0.78) 100%)',
                }}
              />
              <div className="relative flex items-center justify-between gap-2">
                <span className="font-mono-code text-[11px] font-semibold tracking-wide text-[#C8FF00] tabular-nums">
                  DÍA {String(selectedDay.day).padStart(2, '0')} · {PILLAR_LABELS[selectedDay.pillar] || 'Historia'}
                </span>
                <span className="text-[10px] font-mono-code text-white/75 tabular-nums">
                  {selectedDay.story.scenes.length} escenas
                </span>
              </div>
              <div className="relative">
                <p className="text-sm font-bold text-white leading-tight line-clamp-1">
                  {selectedDay.title}
                </p>
                <p className="text-[11px] text-white/75 truncate mt-0.5">
                  {previewMeta.label} · {ATMOSPHERE_LABELS[selectedDay.atmosphere]}
                </p>
              </div>
            </div>

            {/* Compact Status Selector */}
            <div className="p-2 grid grid-cols-4 gap-1 bg-[#141418] border-t border-[#232329]">
              {(['idea', 'audio', 'listo', 'publicado'] as DayStatus[]).map((st) => {
                const meta = DAY_STATUS_META[st];
                const active = selectedDay.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStatus(selectedDay.id, st)}
                    className="py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors border"
                    style={{
                      backgroundColor: active ? meta.bg : 'transparent',
                      borderColor: active ? meta.border : 'transparent',
                      color: active ? meta.color : '#7B808C',
                    }}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#2B2B33] bg-[#16161B] p-4 text-center space-y-2">
            <Film className="w-5 h-5 text-[#C8FF00] mx-auto" />
            <p className="text-xs font-semibold text-white">Sin día seleccionado</p>
            <p className="text-[11px] text-[#8E939E] leading-relaxed">
              Elige un video del calendario para ver su guion, 3 descripciones y audio sincronizado.
            </p>
          </div>
        )}

        {/* TAB: GUION + 3 DESCRIPCIONES */}
        {tab === 'guion' && selectedDay && (
          <div className="space-y-3">
            {/* Script Box */}
            <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#D4D4D8] whitespace-nowrap">
                  Guion ElevenLabs
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('script', selectedDay.script, 'Guion')}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#222228] hover:bg-[#2C2C34] text-[11px] font-medium text-[#E4E4E7] whitespace-nowrap transition-colors"
                >
                  {copiedKey === 'script' ? (
                    <Check className="w-3 h-3 text-[#C8FF00]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copiedKey === 'script' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <textarea
                value={selectedDay.script}
                onChange={(e) =>
                  onUpdateDay(selectedDay.id, { script: e.target.value, updatedAt: Date.now() })
                }
                rows={5}
                className="w-full rounded-lg bg-[#0E0E12] border border-[#232329] px-2.5 py-2 text-xs text-[#E4E4E7] leading-relaxed resize-none focus:outline-none focus:border-[#C8FF00]/60"
                placeholder="Guion continuo listo para ElevenLabs..."
              />
              <div className="flex items-center justify-between text-[10px] text-[#8E939E] font-mono-code tabular-nums">
                <span>{wordCount} palabras</span>
                <span>~{(wordCount / 2.95).toFixed(1)} s @ 2.95 p/s</span>
              </div>
            </div>

            {/* 3 Descriptions + 4-5 Hashtags */}
            <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#D4D4D8] whitespace-nowrap">
                  Descripciones YouTube
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('desc', fullDescCopy, 'Descripción + hashtags')}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#222228] hover:bg-[#2C2C34] text-[11px] font-medium text-[#E4E4E7] whitespace-nowrap transition-colors"
                >
                  {copiedKey === 'desc' ? (
                    <Check className="w-3 h-3 text-[#C8FF00]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  Copiar + #
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#0E0E12] border border-[#232329]">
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
                    className={`py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                      descVariant === v.id
                        ? 'bg-[#25252D] text-[#C8FF00]'
                        : 'text-[#8E939E] hover:text-white'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <p className="rounded-lg bg-[#0E0E12] border border-[#232329] px-2.5 py-2 text-xs text-[#D4D4D8] leading-relaxed min-h-[78px]">
                {activeDescText || 'Sin descripción disponible.'}
              </p>

              <div className="flex items-start gap-1.5 text-[11px] text-[#A3E635] leading-relaxed">
                <Hash className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C8FF00]" />
                <span className="break-words">{tagsLine}</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB: AUDIO LOCAL (0 CUOTA IA) */}
        {tab === 'audio' && (
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.m4a"
              className="hidden"
              onChange={(e) => {
                handleFilePicked(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFilePicked(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              disabled={audioTrimLoading}
              className={`w-full rounded-xl border border-dashed p-5 text-center transition-colors ${
                dragOver
                  ? 'border-[#C8FF00] bg-[#C8FF00]/10'
                  : 'border-[#2D2D36] bg-[#16161B] hover:border-[#C8FF00]/50'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-[#222228] flex items-center justify-center mx-auto mb-2.5">
                {audioTrimLoading ? (
                  <Loader2 className="w-5 h-5 text-[#C8FF00] animate-spin" />
                ) : (
                  <Upload className="w-5 h-5 text-[#C8FF00]" />
                )}
              </div>
              <p className="text-xs font-semibold text-white">
                {audioTrimLoading ? 'Recortando silencios…' : 'Suelta tu MP3 de ElevenLabs'}
              </p>
              <p className="text-[11px] text-[#8E939E] mt-1 leading-relaxed">
                Recorte de silencios y alineación palabra por palabra en local (0 cuota IA, velocidad 1.00×).
              </p>
            </button>

            {voiceover && (
              <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileAudio className="w-4 h-4 text-[#C8FF00] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{voiceover.name}</p>
                      <p className="text-[10px] text-[#8E939E] font-mono-code tabular-nums">
                        {voiceover.duration.toFixed(2)} s
                        {selectedDay?.audioMeta?.trimmedSeconds
                          ? ` · -${selectedDay.audioMeta.trimmedSeconds.toFixed(1)} s silencio`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRemoveVoiceover}
                    title="Quitar audio"
                    className="p-1.5 rounded-md text-[#8E939E] hover:text-red-400 hover:bg-white/[0.06]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {voiceover.peaks && voiceover.peaks.length > 0 && (
                  <div className="h-10 rounded-lg bg-[#0E0E12] border border-[#C8FF00]/35 px-1.5 flex items-center gap-[1.5px] overflow-hidden">
                    {voiceover.peaks.slice(0, 68).map((p, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-full bg-[#C8FF00]/80"
                        style={{ height: `${Math.max(14, Math.round(p * 86))}%` }}
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-[10px] text-[#A1A1AA]">
                  <Scissors className="w-3 h-3 text-[#C8FF00]" />
                  <span>Sincronizado localmente al guion del día (0 cuota IA)</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: ESTILO (PERSONAJE SIEMPRE BLOQUEADO) */}
        {tab === 'estilo' && selectedDay && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-[#C8FF00] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">Personaje principal protegido</p>
                <p className="text-[10px] text-[#8E939E]">
                  Diseño Cine Perfil intacto según la Biblia de Trazo9.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 space-y-2">
              <span className="text-[11px] font-semibold text-[#D4D4D8]">Atmósfera</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['melancolico', 'hollywood', 'ciencia', 'tension', 'amanecer'] as CineAtmosphereId[]).map(
                  (atmo) => (
                    <button
                      key={atmo}
                      type="button"
                      onClick={() =>
                        onUpdateDay(selectedDay.id, {
                          atmosphere: atmo,
                          story: { ...selectedDay.story, atmosphere: atmo },
                          updatedAt: Date.now(),
                        })
                      }
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border whitespace-nowrap transition-colors ${
                        selectedDay.atmosphere === atmo
                          ? 'bg-[#C8FF00]/12 border-[#C8FF00]/60 text-[#C8FF00]'
                          : 'bg-[#0E0E12] border-[#232329] text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {ATMOSPHERE_LABELS[atmo]}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#16161B] border border-[#232329] p-3 space-y-2">
              <span className="text-[11px] font-semibold text-[#D4D4D8]">Color fantasma / recuerdo</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['dorado', 'violeta', 'cian'] as GhostColorId[]).map((gc) => (
                  <button
                    key={gc}
                    type="button"
                    onClick={() =>
                      onUpdateDay(selectedDay.id, {
                        ghostColor: gc,
                        story: { ...selectedDay.story, ghostColor: gc },
                        updatedAt: Date.now(),
                      })
                    }
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border whitespace-nowrap transition-colors ${
                      selectedDay.ghostColor === gc
                        ? 'bg-[#C8FF00]/12 border-[#C8FF00]/60 text-[#C8FF00]'
                        : 'bg-[#0E0E12] border-[#232329] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {GHOST_COLOR_LABELS[gc]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky Specs + Acid Lime Primary Button */}
      <div className="shrink-0 p-3 pt-2.5 border-t border-[#232329] bg-[#121215] space-y-2.5">
        <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono-code tabular-nums text-[#D4D4D8]">
          <div className="rounded-lg bg-[#1A1A1F] border border-[#232329] py-1.5 px-2 flex items-center justify-center gap-1 whitespace-nowrap">
            <Clock className="w-3 h-3 text-[#8E939E]" />
            {Math.round(estDuration)}s
          </div>
          <div className="rounded-lg bg-[#1A1A1F] border border-[#232329] py-1.5 px-2 flex items-center justify-center gap-1 whitespace-nowrap">
            <Film className="w-3 h-3 text-[#8E939E]" />
            9:16
          </div>
          <div className="rounded-lg bg-[#1A1A1F] border border-[#232329] py-1.5 px-2 flex items-center justify-center gap-1 whitespace-nowrap">
            <Monitor className="w-3 h-3 text-[#8E939E]" />
            1080p
          </div>
        </div>

        <button
          type="button"
          disabled={activeView !== 'estudio' && !selectedDay}
          onClick={primaryCtaAction}
          className="w-full py-2.5 px-4 rounded-xl bg-[#C8FF00] hover:bg-[#D8FF3D] active:scale-[0.99] text-[#09090B] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer disabled:opacity-40"
        >
          {activeView === 'estudio' ? (
            <Monitor className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
          {primaryCtaLabel}
        </button>
      </div>
    </aside>
  );
};
