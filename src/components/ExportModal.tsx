import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, Download, Film, Loader2, X, AlertCircle, Check } from 'lucide-react';
import {
  AudioConfig,
  ColorPalette,
  ExportFps,
  ExportOptions,
  ExportProgress,
  ExportQuality,
  ExportResolution,
  ExportResult,
  ParamValues,
  StorySettings,
  YouTubePack,
} from '../types/studio';
import {
  canUseWebCodecsMp4,
  estimateFileSizeMb,
  exportAnimationToMp4,
  formatBytes,
} from '../engine/mp4Exporter';
import { CompiledDrawFn } from '../engine/runner';

interface ExportModalProps {
  open: boolean;
  mode: 'story' | 'visual';
  story: StorySettings | null;
  voiceoverBuffer: AudioBuffer | null;
  youtubePack: YouTubePack | null;
  defaultFilename: string;
  defaultDuration: number;
  drawFn: CompiledDrawFn | null;
  params: ParamValues;
  palette: ColorPalette;
  audioConfig: AudioConfig;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  mode,
  story,
  voiceoverBuffer,
  youtubePack,
  defaultFilename,
  defaultDuration,
  drawFn,
  params,
  palette,
  audioConfig,
  onClose,
}) => {
  const [resolution, setResolution] = useState<ExportResolution>('1080p');
  const [fps, setFps] = useState<ExportFps>(60);
  const [duration, setDuration] = useState<number>(defaultDuration);
  const [quality, setQuality] = useState<ExportQuality>('alta');
  const [includeAudio, setIncludeAudio] = useState<boolean>(
    audioConfig.enabled || Boolean(voiceoverBuffer)
  );
  const [filename, setFilename] = useState<string>(defaultFilename);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(key);
    setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 1800);
  };

  const abortRef = useRef<AbortController | null>(null);
  const supportsWebCodecs = canUseWebCodecsMp4();

  useEffect(() => {
    if (open) {
      setDuration(defaultDuration);
      setFilename(defaultFilename);
      setIncludeAudio(audioConfig.enabled || Boolean(voiceoverBuffer));
      setErrorMsg(null);
    }
  }, [open, defaultDuration, defaultFilename, audioConfig.enabled, voiceoverBuffer]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result]);

  if (!open) return null;

  const options: ExportOptions = {
    resolution,
    fps,
    duration,
    quality,
    includeAudio,
    filename,
  };

  const estMb = estimateFileSizeMb(options);
  const dimLabel = resolution === '1080p' ? '1080 × 1920' : '720 × 1280';

  const handleStartExport = async () => {
    if (mode === 'visual' && !drawFn) {
      setErrorMsg('Corrige los errores de código antes de exportar.');
      return;
    }

    if (result?.url) {
      URL.revokeObjectURL(result.url);
      setResult(null);
    }
    setErrorMsg(null);
    setIsExporting(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const exportResult = await exportAnimationToMp4({
        mode,
        story,
        drawFn,
        params,
        palette,
        audioConfig,
        voiceoverBuffer,
        options,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });
      setResult(exportResult);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error inesperado al exportar.';
      if (msg.toLowerCase().includes('cancel')) {
        setProgress(null);
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClose = () => {
    if (isExporting) {
      abortRef.current?.abort();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#141720] border border-white/[0.12] shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Exportar video vertical 9:16</h2>
            <p className="text-xs text-[#8F95A8] mt-0.5 tabular-nums">
              {dimLabel} · {fps} FPS · {duration} s · ≈ {estMb.toFixed(1)} MB
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-[#8F95A8] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {result ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">Video listo para descargar</p>
                  <p className="text-xs text-[#B7C7C0] mt-0.5 tabular-nums">
                    {result.width}×{result.height} · {result.fps} fps · {formatBytes(result.sizeBytes)} ·{' '}
                    {result.hasAudio ? 'Con audio AAC' : 'Sin audio'}
                  </p>
                </div>
              </div>

              <div className="flex justify-center bg-black rounded-xl border border-white/[0.08] p-3">
                <video
                  src={result.url}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="max-h-[240px] aspect-[9/16] rounded-lg"
                />
              </div>

              {youtubePack && (
                <div className="p-3.5 rounded-xl bg-[#0F1219] border border-white/[0.09] space-y-2.5 max-h-[168px] overflow-y-auto">
                  <p className="text-[11px] font-semibold text-white">
                    Paquete listo para YouTube Shorts
                  </p>
                  {[
                    { key: 'title', label: 'Título', val: youtubePack.title },
                    { key: 'desc', label: 'Descripción', val: youtubePack.description },
                    {
                      key: 'tags',
                      label: 'Etiquetas',
                      val: youtubePack.tags.join(', '),
                    },
                    {
                      key: 'comment',
                      label: 'Comentario fijado',
                      val: youtubePack.pinnedComment,
                    },
                  ].map((item) => (
                    <div key={item.key} className="flex items-start justify-between gap-2 text-[11px]">
                      <div className="min-w-0 flex-1">
                        <span className="text-[#8F95A8] font-medium">{item.label}: </span>
                        <span className="text-[#E4E7F0] break-words">{item.val}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyText(item.key, item.val)}
                        className="p-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.14] text-[#CBD1E0] shrink-0"
                        title="Copiar"
                      >
                        {copiedField === item.key ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  ))}
                  <p className="text-[10px] text-[#7A8094] leading-snug pt-1 border-t border-white/[0.06]">
                    Descarga el MP4 y pega estos datos en YouTube Studio. La subida automática
                    directa requiere vincular OAuth de YouTube Data API v3 en Google Cloud.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-3">
                <a
                  href={result.url}
                  download={result.filename}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#FF4D4D] hover:bg-[#FF6161] text-white text-sm font-semibold transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Descargar .{result.extension}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(result.url);
                    setResult(null);
                    setProgress(null);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-sm font-medium text-white transition-colors"
                >
                  Exportar otro
                </button>
              </div>
            </div>
          ) : isExporting && progress ? (
            <div className="py-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Loader2 className="w-4 h-4 text-[#FF4D4D] animate-spin" />
                  <span className="text-sm font-semibold text-white">{progress.message}</span>
                </div>
                <span className="text-sm font-mono-code tabular-nums text-white">
                  {progress.percent}%
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-[#FF4D4D] transition-all duration-150"
                  style={{ width: `${Math.max(2, progress.percent)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-[#8F95A8] tabular-nums">
                <span>
                  Cuadro {progress.currentFrame} / {progress.totalFrames} · {progress.formatLabel}
                </span>
                <span>
                  {progress.elapsedSec.toFixed(1)}s transcurridos
                  {progress.etaSec > 0.5 ? ` · ~${Math.ceil(progress.etaSec)}s rest.` : ''}
                </span>
              </div>

              <p className="text-[11px] text-[#7A8094] leading-relaxed">
                Cada cuadro se dibuja exactamente al ritmo elegido para evitar tirones o pérdida de calidad.
              </p>

              <button
                type="button"
                onClick={handleCancel}
                className="w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#D7DBE6] transition-colors"
              >
                Cancelar exportación
              </button>
            </div>
          ) : (
            <>
              {/* Filename */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B8BECE]">Nombre del archivo</label>
                <input
                  type="text"
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  placeholder="mi_short_viral"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0F15] border border-white/[0.1] text-sm text-white placeholder-[#5C6376] focus:outline-none focus:border-[#FF4D4D]/70"
                />
              </div>

              {/* Resolution & FPS */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#B8BECE]">Resolución (9:16)</label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0D0F15] border border-white/[0.08]">
                    {(['1080p', '720p'] as ExportResolution[]).map((res) => (
                      <button
                        key={res}
                        type="button"
                        onClick={() => setResolution(res)}
                        className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                          resolution === res
                            ? 'bg-[#222634] text-white'
                            : 'text-[#8F95A8] hover:text-white'
                        }`}
                      >
                        {res === '1080p' ? '1080p' : '720p'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#B8BECE]">Fluidez</label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0D0F15] border border-white/[0.08]">
                    {([30, 60] as ExportFps[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFps(f)}
                        className={`py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                          fps === f
                            ? 'bg-[#222634] text-white'
                            : 'text-[#8F95A8] hover:text-white'
                        }`}
                      >
                        {f} FPS
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#B8BECE]">
                    {voiceoverBuffer ? 'Duración (clavada al MP3)' : 'Duración a exportar'}
                  </label>
                  <span className="text-xs font-mono-code tabular-nums text-white">
                    {duration.toFixed(1)} s
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={90}
                  step={0.5}
                  value={duration}
                  disabled={Boolean(voiceoverBuffer)}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="studio-slider disabled:opacity-50"
                />
              </div>

              {/* Quality & Audio */}
              <div className="flex items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#B8BECE]">Calidad</span>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D0F15] border border-white/[0.08]">
                    {(['media', 'alta'] as ExportQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuality(q)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                          quality === q
                            ? 'bg-[#222634] text-white'
                            : 'text-[#8F95A8] hover:text-white'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <span className="text-xs text-[#C7CCD9]">Incluir audio</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeAudio}
                    onClick={() => setIncludeAudio(!includeAudio)}
                    className={`relative w-9 h-5 rounded-full transition-colors ${
                      includeAudio ? 'bg-[#FF4D4D]' : 'bg-white/[0.14]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                        includeAudio ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </label>
              </div>

              {!supportsWebCodecs && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                  Tu navegador no tiene codificación MP4 directa (WebCodecs). Usaremos grabación en
                  tiempo real como respaldo (recomendamos Chrome o Edge para MP4 H.264 ultra rápido).
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#2A1518] border border-[#FF4D4D]/40 text-xs text-[#FFB3B3]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF6B6B]" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleStartExport}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#FF4D4D] hover:bg-[#FF6161] text-white text-sm font-semibold transition-colors"
              >
                <Film className="w-4 h-4" />
                Renderizar y exportar MP4
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
