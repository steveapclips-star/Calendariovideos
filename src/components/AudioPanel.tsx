import React, { useRef, useState } from 'react';
import { Check, Loader2, Mic, RefreshCw, Trash2, Upload } from 'lucide-react';
import { AudioConfig, MusicalScaleId, VoiceoverTrack } from '../types/studio';
import { liveAudio, MUSICAL_SCALES, SYNTH_TIMBRES } from '../engine/audioSynth';

interface AudioPanelProps {
  audioConfig: AudioConfig;
  isStoryMode: boolean;
  voiceover: VoiceoverTrack | null;
  syncingAudio: boolean;
  syncError: string | null;
  onChangeAudio: (next: AudioConfig) => void;
  onUploadVoiceover: (file: File) => Promise<void>;
  onRemoveVoiceover: () => void;
  onSyncAudioToScenes: (topicHint?: string) => Promise<void>;
}

export const AudioPanel: React.FC<AudioPanelProps> = ({
  audioConfig,
  isStoryMode,
  voiceover,
  syncingAudio,
  syncError,
  onChangeAudio,
  onUploadVoiceover,
  onRemoveVoiceover,
  onSyncAudioToScenes,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [topicHint, setTopicHint] = useState('');

  const update = (patch: Partial<AudioConfig>) => {
    onChangeAudio({ ...audioConfig, ...patch });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      await onUploadVoiceover(file);
    } catch {
      setUploadError('No se pudo leer este audio. Prueba con MP3, WAV o M4A.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto px-4 py-4 space-y-6">
      {/* Step 2: Upload ElevenLabs MP3 & auto-sync */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Mic className="w-3.5 h-3.5 text-[#FF6B6B]" />
          <h3 className="text-xs font-semibold text-white">Paso 2: Subir MP3 y Sincronizar</h3>
        </div>
        <p className="text-[11px] text-[#8F95A8] leading-relaxed">
          Sube el MP3 o WAV de ElevenLabs (o tu voz). El estudio dibuja la onda real, transcribe
          cada frase y sincroniza planos, zooms y subtítulos exactos.
        </p>

        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {voiceover ? (
          <div className="p-3 rounded-xl bg-[#161923] border border-white/[0.1] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{voiceover.name}</p>
                <p className="text-[11px] text-[#8F95A8] font-mono-code tabular-nums mt-0.5">
                  Duración exacta: {voiceover.duration.toFixed(2)} s
                </p>
              </div>
              <button
                type="button"
                onClick={onRemoveVoiceover}
                title="Quitar audio"
                className="p-1.5 rounded-md text-[#8F95A8] hover:text-[#FF6B6B] hover:bg-white/[0.06] shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {isStoryMode && (
              <div className="space-y-2 pt-1 border-t border-white/[0.07]">
                <input
                  type="text"
                  value={topicHint}
                  onChange={(e) => setTopicHint(e.target.value)}
                  placeholder="Tema opcional (ej. hábito de un cantante…)"
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F15] border border-white/[0.1] text-[11px] text-white placeholder-[#5C6376] focus:outline-none focus:border-[#FF4D4D]/70"
                />

                <button
                  type="button"
                  disabled={syncingAudio}
                  onClick={() => onSyncAudioToScenes(topicHint.trim() || undefined)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FF4D4D] hover:bg-[#FF6161] disabled:opacity-55 text-xs font-semibold text-white transition-colors"
                >
                  {syncingAudio ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Transcribiendo y sincronizando…
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      Sincronizar escenas al MP3
                    </>
                  )}
                </button>

                {voiceover.transcript && (
                  <div className="p-2.5 rounded-lg bg-[#101A17] border border-emerald-500/30 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
                      <Check className="w-3 h-3" />
                      <span>Transcripción sincronizada</span>
                    </div>
                    <p className="text-[11px] text-[#C8D6D0] leading-relaxed max-h-24 overflow-y-auto">
                      {voiceover.transcript}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#A7AEC0]">Volumen de voz</span>
                <span className="text-[11px] font-mono-code tabular-nums text-white">
                  {Math.round((audioConfig.voiceVolume ?? 1) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.4}
                step={0.05}
                value={audioConfig.voiceVolume ?? 1}
                onChange={(e) => update({ voiceVolume: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-[#CBD1E0] transition-colors"
            >
              Cambiar archivo MP3/WAV
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-dashed border-[#FF4D4D]/45 hover:border-[#FF4D4D] bg-[#18151B] hover:bg-[#221820] text-xs font-semibold text-white transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#FF6B6B]" />
            {uploading ? 'Leyendo forma de onda…' : 'Subir MP3 / WAV / M4A'}
          </button>
        )}

        {uploadError && <p className="text-[11px] text-[#FF8A8A]">{uploadError}</p>}
        {syncError && (
          <div className="p-2.5 rounded-lg bg-[#2A1518] border border-[#FF4D4D]/40 text-[11px] text-[#FFB3B3]">
            {syncError}
          </div>
        )}

        {isStoryMode && !voiceover && (
          <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#161923] border border-white/[0.08] cursor-pointer select-none">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white">Voz guía del navegador</p>
              <p className="text-[10px] text-[#8F95A8] mt-0.5">
                Preescucha gratis antes de grabar tu MP3
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(audioConfig.autoNarrate)}
              onClick={() => update({ autoNarrate: !audioConfig.autoNarrate })}
              className={`relative w-10 h-5 rounded-full shrink-0 transition-colors ${
                audioConfig.autoNarrate ? 'bg-[#FF4D4D]' : 'bg-white/[0.14]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  audioConfig.autoNarrate ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </label>
        )}
      </section>

      <hr className="border-white/[0.07]" />

      {/* Background synth & SFX */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold text-white">
            {isStoryMode ? 'Efectos sutiles de corte' : 'Sonido procedural'}
          </h3>
          <p className="text-[11px] text-[#8F95A8] mt-0.5 leading-snug">
            {isStoryMode
              ? 'Sonidos suaves al cambiar de plano (se mezclan al MP4).'
              : 'Cada rebote o transición genera música exportada al MP4.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={audioConfig.enabled}
          onClick={() => update({ enabled: !audioConfig.enabled })}
          className={`relative w-10 h-5 rounded-full shrink-0 transition-colors ${
            audioConfig.enabled ? 'bg-[#FF4D4D]' : 'bg-white/[0.14]'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
              audioConfig.enabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      <div
        className={`space-y-4 transition-opacity ${
          audioConfig.enabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
        }`}
      >
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs text-[#A7AEC0]">Volumen de efectos</label>
            <span className="text-xs font-mono-code tabular-nums text-white">
              {Math.round(audioConfig.volume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={audioConfig.volume}
            onChange={(e) => update({ volume: Number(e.target.value) })}
            className="studio-slider"
          />
        </section>

        {!isStoryMode && (
          <>
            <section className="space-y-2">
              <label className="text-xs font-semibold text-[#D7DBE6]">Escala musical</label>
              <div className="space-y-1.5">
                {(Object.keys(MUSICAL_SCALES) as MusicalScaleId[]).map((scaleId) => {
                  const active = audioConfig.scale === scaleId;
                  return (
                    <button
                      key={scaleId}
                      type="button"
                      onClick={() => update({ scale: scaleId })}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                        active
                          ? 'bg-[#1D212C] border-white/30 text-white font-medium'
                          : 'bg-[#151820] border-white/[0.06] text-[#9BA1B4] hover:text-white'
                      }`}
                    >
                      <span>{MUSICAL_SCALES[scaleId].label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
            <section className="space-y-2">
              <label className="text-xs font-semibold text-[#D7DBE6]">Timbre</label>
              <div className="grid grid-cols-2 gap-2">
                {SYNTH_TIMBRES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => update({ timbre: t.id })}
                    className={`py-2 px-3 rounded-lg border text-xs transition-colors ${
                      audioConfig.timbre === t.id
                        ? 'bg-[#1D212C] border-white/30 text-white font-medium'
                        : 'bg-[#151820] border-white/[0.06] text-[#9BA1B4] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            liveAudio.unlock();
            liveAudio.playPreviewChord(audioConfig);
          }}
          className="w-full py-2 rounded-lg bg-[#1D212C] hover:bg-[#262B3A] border border-white/[0.1] text-xs font-medium text-white transition-colors"
        >
          Probar sonido
        </button>
      </div>
    </div>
  );
};
