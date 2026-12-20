import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Sparkles, X, Check } from 'lucide-react';
import {
  CineAtmosphereId,
  GhostColorId,
  OutfitArchetype,
  StorySettings,
  ThemeSkill,
} from '../types/studio';

const OUTFITS: { id: OutfitArchetype; label: string; hint: string }[] = [
  { id: 'futbol', label: 'Fútbol', hint: 'Camiseta + # número' },
  { id: 'gala', label: 'Gala', hint: 'Traje oscuro + dorado' },
  { id: 'ejecutivo', label: 'Ejecutivo', hint: 'Blazer + corbata' },
  { id: 'casual', label: 'Hoodie', hint: 'Urbano moderno' },
  { id: 'novela', label: 'Abrigo', hint: 'Cuello alto + largo' },
];

const ATMOSPHERES: { id: CineAtmosphereId; label: string; hint: string; dot: string }[] = [
  { id: 'melancolico', label: 'Melancólico', hint: 'Noche fría / lluvia', dot: '#8F7CFF' },
  { id: 'hollywood', label: 'Hollywood', hint: 'Dorado / flashes', dot: '#F4BE5E' },
  { id: 'ciencia', label: 'Ciencia', hint: 'Cian limpio', dot: '#4CD6F5' },
  { id: 'tension', label: 'Tensión', hint: 'Rojo oscuro', dot: '#F05B63' },
  { id: 'amanecer', label: 'Amanecer', hint: 'Cálido / épico', dot: '#FFAE6B' },
];

const GHOST_COLORS: { id: GhostColorId; label: string; hint: string; dot: string }[] = [
  { id: 'violeta', label: 'Violeta', hint: 'Recuerdo', dot: '#9E8CFF' },
  { id: 'dorado', label: 'Dorado', hint: 'Fama / Ego', dot: '#F4BE5E' },
  { id: 'cian', label: 'Cian', hint: 'Mente / Idea', dot: '#4CD6F5' },
];

function compressImage(file: File, maxDim = 420, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const cw = Math.max(1, Math.round(img.width * scale));
        const ch = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

interface StylePanelProps {
  story: StorySettings;
  onChangeStory: (next: StorySettings) => void;
  onSaveAnalyzedSkill: (skill: ThemeSkill, appliedStoryPatch: Partial<StorySettings>) => void;
}

export const StylePanel: React.FC<StylePanelProps> = ({
  story,
  onChangeStory,
  onSaveAnalyzedSkill,
}) => {
  const [refs, setRefs] = useState<string[]>([]);
  const [niche, setNiche] = useState('Tendencias virales con identidad Cine Perfil');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analyzedMsg, setAnalyzedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3 - refs.length);
    if (!files.length) return;
    setErrorMsg(null);
    setAnalyzedMsg(null);
    try {
      const compressed = await Promise.all(files.map((f) => compressImage(f)));
      setRefs((prev) => [...prev, ...compressed].slice(0, 3));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al cargar la imagen.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAnalyzeReferences = async () => {
    if (refs.length === 0) return;
    setErrorMsg(null);
    setAnalyzedMsg(null);
    setAnalyzing(true);
    try {
      const res = await fetch('/api/studio/analyze-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: refs, niche }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo analizar la paleta.');

      const sk = data.skill as Omit<ThemeSkill, 'id' | 'createdAt'>;
      const newSkill: ThemeSkill = {
        ...sk,
        style: 'cine_perfil',
        characterStyle: 'cine_perfil',
        id: `skill_ref_${Date.now()}`,
        referenceImages: refs,
        createdAt: Date.now(),
      };

      onSaveAnalyzedSkill(newSkill, {
        style: 'cine_perfil',
        characterStyle: 'cine_perfil',
        eyeStyle: 'ninguno',
        outlineWeight: 'ninguno',
        bodyProportion: 'estilizado',
        atmosphere: sk.atmosphere || story.atmosphere || 'melancolico',
        ghostColor: sk.ghostColor || story.ghostColor || 'violeta',
        colorA: sk.colorA || story.colorA,
        colorB: sk.colorB || story.colorB,
        skinColorA: sk.skinColorA || story.skinColorA,
        skinColorB: sk.skinColorB || story.skinColorB,
        hairColorA: sk.hairColorA || story.hairColorA,
        hairColorB: sk.hairColorB || story.hairColorB,
        eyeColorA: '#151821',
        eyeColorB: '#151821',
      });
      setAnalyzedMsg(`Paleta "${newSkill.name}" aplicada a Cine Perfil.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al analizar referencias.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto px-4 py-4 space-y-5">
      {/* Pure Cine Perfil Identity Controls */}
      <section className="space-y-4">
        <div>
          <h3 className="text-xs font-semibold text-white">Identidad fija: Cine Perfil</h3>
          <p className="text-[11px] text-[#8F95A8] leading-relaxed mt-0.5">
            Todos tus Shorts mantienen el mismo personaje sombreado de perfil. Solo cambias la
            atmósfera, el brillo y los colores según el tema.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-[#D7DBE6]">Atmósfera de luz</label>
          <div className="grid grid-cols-2 gap-1.5">
            {ATMOSPHERES.map((atm) => {
              const active = (story.atmosphere || 'melancolico') === atm.id;
              return (
                <button
                  key={atm.id}
                  type="button"
                  onClick={() =>
                    onChangeStory({
                      ...story,
                      style: 'cine_perfil',
                      characterStyle: 'cine_perfil',
                      atmosphere: atm.id,
                    })
                  }
                  className={`flex items-start gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors ${
                    active
                      ? 'bg-[#222634] border-[#FF4D4D]/75 text-white'
                      : 'bg-[#0D0F14] border-white/[0.07] text-[#9BA1B4] hover:text-white'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 mt-0.5"
                    style={{ backgroundColor: atm.dot }}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold truncate">{atm.label}</p>
                    <p className="text-[9px] text-[#7F869B] truncate">{atm.hint}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-[#D7DBE6]">Ropa del personaje</label>
          <div className="grid grid-cols-3 gap-1.5">
            {OUTFITS.map((of) => {
              const active = (story.outfit || 'casual') === of.id;
              return (
                <button
                  key={of.id}
                  type="button"
                  onClick={() => onChangeStory({ ...story, outfit: of.id })}
                  className={`px-2 py-2 rounded-lg border text-left transition-colors ${
                    active
                      ? 'bg-[#222634] border-[#FF4D4D]/75 text-white'
                      : 'bg-[#0D0F14] border-white/[0.07] text-[#9BA1B4] hover:text-white'
                  }`}
                >
                  <p className="text-[11px] font-semibold truncate">{of.label}</p>
                  <p className="text-[9px] text-[#7F869B] truncate">{of.hint}</p>
                </button>
              );
            })}
          </div>
          {(story.outfit || 'casual') === 'futbol' && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <label className="text-[11px] text-[#A7AEC0]">Número en la camiseta</label>
              <input
                type="text"
                maxLength={3}
                value={story.jerseyNumberA || '7'}
                onChange={(e) => onChangeStory({ ...story, jerseyNumberA: e.target.value })}
                className="w-16 px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-white/[0.12] text-xs text-center text-white font-mono-code focus:outline-none focus:border-[#FF4D4D]/70"
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-[#D7DBE6]">Color de figura fantasma</label>
          <div className="grid grid-cols-3 gap-1.5">
            {GHOST_COLORS.map((gc) => {
              const active = (story.ghostColor || 'violeta') === gc.id;
              return (
                <button
                  key={gc.id}
                  type="button"
                  onClick={() => onChangeStory({ ...story, ghostColor: gc.id })}
                  className={`p-2 rounded-lg border text-left transition-colors ${
                    active
                      ? 'bg-[#222634] border-white/30 text-white'
                      : 'bg-[#0D0F14] border-white/[0.07] text-[#9BA1B4] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: gc.dot }}
                    />
                    <span className="text-[11px] font-medium">{gc.label}</span>
                  </div>
                  <p className="text-[9px] text-[#7F869B] mt-0.5 truncate">{gc.hint}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 items-center">
          <div className="space-y-1">
            <label className="text-[10px] text-[#9BA1B4]">Posición de subtítulos</label>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#0D0F14] border border-white/[0.08]">
              {(['arriba', 'centro'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onChangeStory({ ...story, captionPosition: pos })}
                  className={`py-1.5 rounded-md text-[10px] font-medium capitalize transition-colors ${
                    story.captionPosition === pos
                      ? 'bg-[#222634] text-white'
                      : 'text-[#8F95A8] hover:text-white'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-[11px] text-[#CBD1E0] cursor-pointer mt-4">
            <span>Brillo texto</span>
            <input
              type="checkbox"
              checked={story.captionGlow !== false}
              onChange={(e) => onChangeStory({ ...story, captionGlow: e.target.checked })}
              className="accent-[#FF4D4D]"
            />
          </label>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#9BA1B4]">
            <span>Desenfoque de cine</span>
            <span className="font-mono-code tabular-nums text-white">
              {Math.round((story.cineBlurIntensity ?? 1) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.1}
            value={story.cineBlurIntensity ?? 1}
            onChange={(e) =>
              onChangeStory({ ...story, cineBlurIntensity: Number(e.target.value) })
            }
            className="studio-slider"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-[11px] text-[#CBD1E0]">
            <span className="truncate">Ropa {story.nameA || 'A'}</span>
            <input
              type="color"
              value={story.colorA}
              onChange={(e) => onChangeStory({ ...story, colorA: e.target.value })}
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-[11px] text-[#CBD1E0]">
            <span className="truncate">Ropa {story.nameB || 'B'}</span>
            <input
              type="color"
              value={story.colorB}
              onChange={(e) => onChangeStory({ ...story, colorB: e.target.value })}
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-[11px] text-[#CBD1E0]">
            <span className="truncate">Cabello A</span>
            <input
              type="color"
              value={story.hairColorA || '#241D22'}
              onChange={(e) => onChangeStory({ ...story, hairColorA: e.target.value })}
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-[11px] text-[#CBD1E0]">
            <span className="truncate">Cabello B</span>
            <input
              type="color"
              value={story.hairColorB || '#3D2A24'}
              onChange={(e) => onChangeStory({ ...story, hairColorB: e.target.value })}
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </label>
        </div>
      </section>

      <hr className="border-white/[0.07]" />

      {/* Reference image -> mood & palette extractor locked to Cine Perfil */}
      <section className="space-y-3">
        <div>
          <h4 className="text-xs font-semibold text-white">Extraer paleta de una referencia</h4>
          <p className="text-[11px] text-[#8F95A8] leading-relaxed mt-0.5">
            Sube 1 a 3 capturas para copiar su luz, color de fantasma y paleta sin cambiar el
            diseño Cine Perfil.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleAddFiles}
          className="hidden"
        />

        <div className="grid grid-cols-3 gap-2">
          {refs.map((src, idx) => (
            <div
              key={idx}
              className="relative aspect-[9/14] rounded-lg overflow-hidden border border-white/[0.12] bg-[#0D0F15]"
            >
              <img src={src} alt={`Referencia ${idx + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                aria-label="Quitar referencia"
                onClick={() => setRefs((prev) => prev.filter((_, i) => i !== idx))}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-[#FF4D4D]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          {refs.length < 3 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="aspect-[9/14] rounded-lg border border-dashed border-white/[0.18] hover:border-[#FF4D4D]/70 bg-[#12151E] flex flex-col items-center justify-center gap-1.5 text-[#8F95A8] hover:text-white transition-colors"
            >
              <ImagePlus className="w-4 h-4" />
              <span className="text-[10px] font-medium">Subir</span>
            </button>
          )}
        </div>

        <input
          type="text"
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          placeholder="Nombre o vibra de la receta…"
          className="w-full px-3 py-2 rounded-lg bg-[#0D0F15] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
        />

        <button
          type="button"
          disabled={refs.length === 0 || analyzing}
          onClick={handleAnalyzeReferences}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/[0.08] hover:bg-[#FF4D4D] border border-white/[0.1] disabled:opacity-45 text-xs font-semibold text-white transition-colors"
        >
          {analyzing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Extrayendo paleta…
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Aplicar paleta a Cine Perfil
            </>
          )}
        </button>

        {errorMsg && (
          <div className="p-2.5 rounded-lg bg-[#2A1518] border border-[#FF4D4D]/40 text-[11px] text-[#FFB3B3]">
            {errorMsg}
          </div>
        )}
        {analyzedMsg && (
          <div className="p-2.5 rounded-lg bg-[#12261D] border border-emerald-500/40 text-[11px] text-emerald-200 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{analyzedMsg}</span>
          </div>
        )}
      </section>
    </div>
  );
};
