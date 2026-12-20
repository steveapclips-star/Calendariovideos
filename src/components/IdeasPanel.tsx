import React, { useState } from 'react';
import {
  Loader2,
  Sparkles,
  Wand2,
  BookmarkCheck,
  Trash2,
  ArrowRight,
  RotateCcw,
  Globe,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from 'lucide-react';
import {
  CineAtmosphereId,
  GhostColorId,
  ScriptToneId,
  ShortIdea,
  StoryScene,
  StorySettings,
  ThemeSkill,
  YouTubePack,
} from '../types/studio';

const TONES: { id: ScriptToneId; label: string; hint: string }[] = [
  { id: 'epico_fama', label: 'Épico', hint: 'Superación e íconos' },
  { id: 'tenso_impactante', label: 'Crisis', hint: 'Golpe real y lección' },
  { id: 'viral_curioso', label: 'Psique', hint: 'Mente tras el problema' },
  { id: 'gracioso_absurdo', label: 'Humano', hint: 'Ironía y enseñanza' },
];

const TONE_LABEL: Record<ScriptToneId, string> = {
  viral_curioso: 'Psique · Enseñanza',
  gracioso_absurdo: 'Humano · Enseñanza',
  tenso_impactante: 'Crisis · Lección',
  epico_fama: 'Épico · Superación',
};

const OUTFIT_LABEL: Record<string, string> = {
  futbol: 'Fútbol',
  gala: 'Gala',
  ejecutivo: 'Ejecutivo',
  casual: 'Hoodie',
  novela: 'Abrigo',
};

const VISUAL_PRESETS = [
  'Estadio nocturno iluminado, camiseta de fútbol y zooms dramáticos',
  'Escenario de concierto con luces LED, smoking de gala y fantasma dorado',
  'Cancha de barrio al anochecer, lluvia fina y transición a podio',
  'Calle urbana al atardecer con hoodie oscuro y fantasma cian',
];

const QUICK_TOPICS = [
  'Cristiano Ronaldo y cómo superó salir de casa a los 12 años',
  'Lionel Messi y el rechazo por su crecimiento antes de triunfar',
  'Michael Jordan cuando fue cortado del equipo de su instituto',
  'Bad Bunny y el miedo al éxito trabajando en un supermercado',
  'Keanu Reeves y las pérdidas reales que moldearon su humildad',
  'Eminem y los rechazos antes de encontrar su propia voz',
];

const ATMOSPHERE_LABEL: Record<CineAtmosphereId, string> = {
  melancolico: 'Melancólico',
  hollywood: 'Hollywood',
  ciencia: 'Ciencia',
  tension: 'Tensión',
  amanecer: 'Amanecer',
};

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

interface GeneratedEpisodePayload {
  skill: Omit<ThemeSkill, 'id' | 'createdAt'>;
  scenes: Omit<StoryScene, 'id'>[];
  youtube: YouTubePack;
}

interface IdeasPanelProps {
  skills: ThemeSkill[];
  activeSkillId: string | null;
  usedTitles: string[];
  visualDirection: string;
  onChangeVisualDirection: (next: string) => void;
  onClearUsedTitles: () => void;
  onSelectSkill: (skill: ThemeSkill) => void;
  onDeleteSkill: (id: string) => void;
  onApplyEpisode: (
    title: string,
    skill: ThemeSkill,
    story: StorySettings,
    youtube: YouTubePack
  ) => void;
}

export const IdeasPanel: React.FC<IdeasPanelProps> = ({
  skills,
  activeSkillId,
  usedTitles,
  visualDirection,
  onChangeVisualDirection,
  onClearUsedTitles,
  onSelectSkill,
  onDeleteSkill,
  onApplyEpisode,
}) => {
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState<ScriptToneId>('epico_fama');
  const [targetDuration, setTargetDuration] = useState(50);
  const [ideas, setIdeas] = useState<ShortIdea[]>([]);
  const [webStatus, setWebStatus] = useState<{ grounded: boolean; total: number } | null>(null);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [loadingMode, setLoadingMode] = useState<'tendencias' | 'tema' | null>(null);
  const [buildingIdx, setBuildingIdx] = useState<number | null>(null);
  const [buildingDirect, setBuildingDirect] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeSkill = skills.find((s) => s.id === activeSkillId) || null;

  const handleSearchIdeas = async (searchMode: 'tendencias' | 'tema') => {
    const cleanTopic = topic.trim();
    if (searchMode === 'tema' && !cleanTopic) {
      setErrorMsg('Escribe un tema o pulsa “Buscar tendencias en internet”.');
      return;
    }

    setErrorMsg(null);
    setLoadingMode(searchMode);
    setWebStatus(null);
    try {
      const res = await fetch('/api/studio/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: searchMode === 'tendencias' ? '' : cleanTopic,
          tone,
          targetDuration,
          visualDirection,
          useWebSearch: true,
          searchMode,
          usedTitles,
          skillName: activeSkill?.name,
          skillNotes: activeSkill
            ? `${activeSkill.toneGuide}. Atmósfera: ${activeSkill.atmosphere || 'hollywood'}.`
            : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudieron buscar ideas en internet.');
      const list = Array.isArray(data.ideas) ? (data.ideas as ShortIdea[]) : [];
      setIdeas(list);
      setExpandedIdx(list.length > 0 ? 0 : null);
      setWebStatus({
        grounded: Boolean(data.webGrounded),
        total: Number(data.totalSources) || 0,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error de conexión al buscar tendencias.');
    } finally {
      setLoadingMode(null);
    }
  };

  const handleCopyScript = async (script: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(script);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((prev) => (prev === idx ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const buildAndApply = async (idea: ShortIdea, idx: number | null) => {
    setErrorMsg(null);
    if (idx === null) setBuildingDirect(true);
    else setBuildingIdx(idx);

    try {
      const res = await fetch('/api/studio/generate-episode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: idea.title,
          hook: idea.hook,
          concept: idea.concept,
          script: idea.script,
          tone: idea.tone || tone,
          atmosphere: idea.atmosphere,
          ghostColor: idea.ghostColor,
          outfit: idea.outfit,
          backdrop: idea.backdrop,
          visualDirection,
          targetDuration,
          existingSkill: activeSkill
            ? {
                name: activeSkill.name,
                niche: activeSkill.niche,
                style: 'cine_perfil',
                characterStyle: 'cine_perfil',
                eyeStyle: 'ninguno',
                outlineWeight: 'ninguno',
                bodyProportion: 'estilizado',
                lightingMood: activeSkill.lightingMood || 'nocturno',
                atmosphere: activeSkill.atmosphere || idea.atmosphere || 'hollywood',
                ghostColor: activeSkill.ghostColor || idea.ghostColor || 'dorado',
                tone: idea.tone || tone,
                outfit: activeSkill.outfit,
                defaultBackdrop: activeSkill.defaultBackdrop,
                nameA: activeSkill.nameA,
                nameB: activeSkill.nameB,
                colorA: activeSkill.colorA,
                colorB: activeSkill.colorB,
                skinColorA: activeSkill.skinColorA,
                skinColorB: activeSkill.skinColorB,
                hairColorA: activeSkill.hairColorA,
                hairColorB: activeSkill.hairColorB,
                eyeColorA: '#151821',
                eyeColorB: '#151821',
                jerseyNumberA: activeSkill.jerseyNumberA,
              }
            : null,
        }),
      });
      const data = (await res.json()) as GeneratedEpisodePayload & { error?: string };
      if (!res.ok) throw new Error(data.error || 'No se pudo montar el video.');

      const chosenAtmosphere: CineAtmosphereId =
        data.skill.atmosphere || idea.atmosphere || 'hollywood';
      const chosenGhost: GhostColorId =
        data.skill.ghostColor ||
        idea.ghostColor ||
        (chosenAtmosphere === 'hollywood' ? 'dorado' : 'violeta');

      const createdSkill: ThemeSkill = activeSkill ?? {
        ...data.skill,
        style: 'cine_perfil',
        characterStyle: 'cine_perfil',
        atmosphere: chosenAtmosphere,
        ghostColor: chosenGhost,
        tone: idea.tone || tone,
        visualDirection: visualDirection || undefined,
        id: `skill_${Date.now()}`,
        createdAt: Date.now(),
      };

      const builtScenes: StoryScene[] = data.scenes.map((sc, sIdx) => ({
        ...sc,
        id: `ai_sc_${Date.now()}_${sIdx}`,
        duration: Math.max(1.2, Number(sc.duration) || 4.4),
      }));

      const builtStory: StorySettings = {
        style: 'cine_perfil',
        characterStyle: 'cine_perfil',
        eyeStyle: 'ninguno',
        outlineWeight: 'ninguno',
        bodyProportion: 'estilizado',
        lightingMood: createdSkill.lightingMood || 'nocturno',
        atmosphere: chosenAtmosphere,
        ghostColor: chosenGhost,
        tone: idea.tone || tone,
        captionGlow: true,
        cineBlurIntensity: 1,
        visualDirection: visualDirection || undefined,
        outfit: createdSkill.outfit || idea.outfit || 'casual',
        nameA: createdSkill.nameA || 'Él',
        nameB: createdSkill.nameB || 'Mente',
        colorA: createdSkill.colorA || '#C84B59',
        colorB: createdSkill.colorB || '#D89F80',
        skinColorA: createdSkill.skinColorA || '#E4B896',
        skinColorB: createdSkill.skinColorB || '#EAC4A6',
        hairColorA: createdSkill.hairColorA || '#241D22',
        hairColorB: createdSkill.hairColorB || '#3D2A24',
        eyeColorA: '#151821',
        eyeColorB: '#151821',
        jerseyNumberA: createdSkill.jerseyNumberA || '7',
        captionPosition: 'arriba',
        showVignette: true,
        scenes: builtScenes,
      };

      onApplyEpisode(idea.title, createdSkill, builtStory, data.youtube);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al montar el Short.');
    } finally {
      setBuildingIdx(null);
      setBuildingDirect(false);
    }
  };

  const handleDirectBuild = () => {
    const cleanTopic = topic.trim();
    if (!cleanTopic) return;
    buildAndApply(
      {
        title: cleanTopic,
        hook: '',
        concept: cleanTopic,
        script: '',
        tone,
        style: 'cine_perfil',
        characterStyle: 'cine_perfil',
        outfit: 'casual',
        backdrop: 'alfombra_roja',
        skillName: 'Cine Perfil',
      },
      null
    );
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto px-4 py-4 space-y-5">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-white">Paso 1: Ideas reales de internet</h3>
          {usedTitles.length > 0 && (
            <button
              type="button"
              onClick={onClearUsedTitles}
              className="flex items-center gap-1 text-[10px] text-[#7D8499] hover:text-white transition-colors"
              title="Reiniciar memoria de títulos usados"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              {usedTitles.length} usados
            </button>
          )}
        </div>
        <p className="text-[11px] text-[#8F95A8] leading-relaxed">
          <strong className="text-[#D7DBE6]">Historias humanas virales:</strong> hook brutal,
          desarrollo lleno de emociones (sin tecnicismos), moraleja de ~4 s y CTA de ~2 s. Entre
          40 y 60 s exactos.
        </p>
      </div>

      {/* Narrative Tone Selector (independent from visual design) */}
      <div className="space-y-1.5">
        <span className="text-[11px] text-[#9BA1B4]">Tono del guion (sin cambiar el diseño)</span>
        <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#0D0F14] border border-white/[0.08]">
          {TONES.map((t) => {
            const active = tone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTone(t.id)}
                title={t.hint}
                className={`py-1.5 rounded-md text-[11px] font-medium truncate transition-colors ${
                  active ? 'bg-[#232735] text-white' : 'text-[#8F95A8] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Live Internet Trend Discovery Button */}
      <button
        type="button"
        disabled={loadingMode !== null}
        onClick={() => handleSearchIdeas('tendencias')}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FF4D4D] hover:bg-[#FF6161] disabled:opacity-55 text-xs font-semibold text-white transition-colors"
      >
        {loadingMode === 'tendencias' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Buscando en internet y redactando…
          </>
        ) : (
          <>
            <Globe className="w-4 h-4" />
            Buscar tendencias reales en internet
          </>
        )}
      </button>

      {/* Optional specific topic + visual direction */}
      <div className="space-y-3 pt-1 border-t border-white/[0.07]">
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-[#C9CEDB]">
            O escribe un tema específico
          </label>
          <textarea
            rows={2}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Ej: Un problema real de Messi, Bad Bunny, Keanu Reeves o un cantante…"
            className="w-full resize-none px-3 py-2 rounded-xl bg-[#0D0F15] border border-white/[0.12] text-xs text-white placeholder-[#5C6376] focus:outline-none focus:border-[#FF4D4D]/70"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loadingMode !== null || !topic.trim()}
            onClick={() => handleSearchIdeas('tema')}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.1] disabled:opacity-45 text-xs font-medium text-white transition-colors"
          >
            {loadingMode === 'tema' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Buscando…
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#FFD447]" />
                4 ideas con web
              </>
            )}
          </button>
          <button
            type="button"
            disabled={buildingDirect || buildingIdx !== null || !topic.trim()}
            onClick={handleDirectBuild}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.1] disabled:opacity-45 text-xs font-medium text-white transition-colors"
          >
            {buildingDirect ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Montando…
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5" />
                Montar directo
              </>
            )}
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-[#C9CEDB]">
            ¿Cómo quieres que se vea el video?
          </label>
          <textarea
            rows={2}
            value={visualDirection}
            onChange={(e) => onChangeVisualDirection(e.target.value)}
            placeholder="Ej: Estadio nocturno, camiseta #7, luces LED o calle al atardecer…"
            className="w-full resize-none px-3 py-2 rounded-xl bg-[#0D0F15] border border-white/[0.1] text-xs text-white placeholder-[#5C6376] focus:outline-none focus:border-[#FF4D4D]/70"
          />
          <div className="flex flex-wrap gap-1">
            {VISUAL_PRESETS.map((vp) => (
              <button
                key={vp}
                type="button"
                onClick={() => onChangeVisualDirection(vp)}
                className="px-2 py-1 rounded-md bg-[#161923] hover:bg-[#222634] border border-white/[0.07] text-[10px] text-[#9BA1B4] hover:text-white transition-colors text-left"
              >
                {vp.split(',')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#A7AEC0]">
            <span>Duración del Short (40–60 s)</span>
            <span className="font-mono-code tabular-nums text-white">{targetDuration} s</span>
          </div>
          <input
            type="range"
            min={40}
            max={60}
            step={5}
            value={targetDuration}
            onChange={(e) => setTargetDuration(Number(e.target.value))}
            className="studio-slider"
          />
          <div className="flex justify-between text-[10px] text-[#6B7286]">
            <span>40 s mín.</span>
            <span>50 s</span>
            <span>60 s máx.</span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] text-[#7F869B]">Disparadores rápidos</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_TOPICS.map((qt) => (
            <button
              key={qt}
              type="button"
              onClick={() => setTopic(qt)}
              className="px-2.5 py-1 rounded-lg bg-[#171A24] hover:bg-[#222634] border border-white/[0.08] text-[11px] text-[#CBD1E0] hover:text-white transition-colors text-left"
            >
              {qt}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#2A1518] border border-[#FF4D4D]/40 text-xs text-[#FFB3B3] leading-relaxed">
          {errorMsg}
        </div>
      )}

      {ideas.length > 0 && (
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-white">
              Ideas listas (~{targetDuration} s)
            </h4>
            {webStatus && (
              <span className="text-[10px] text-[#8F95A8] tabular-nums">
                {webStatus.grounded ? `${webStatus.total} fuentes web` : 'Sin enlaces web'}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {ideas.map((idea, idx) => {
              const isBuilding = buildingIdx === idx;
              const isExpanded = expandedIdx === idx;
              const words = countWords(idea.script || '');
              const estSec = Math.round(words / 3);
              const atmLabel = idea.atmosphere ? ATMOSPHERE_LABEL[idea.atmosphere] : 'Cine';
              const toneLabel = TONE_LABEL[idea.tone] || 'Viral';
              const sources = Array.isArray(idea.sources) ? idea.sources : [];

              return (
                <div
                  key={`${idea.title}_${idx}`}
                  className="p-3 rounded-xl bg-[#151821] border border-white/[0.09] space-y-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#8F95A8] mb-1">
                      <span className="font-medium text-[#FFD447]">{toneLabel}</span>
                      <span className="font-mono-code tabular-nums">
                        {words > 0 ? `${words} pal · ~${estSec} s` : `${targetDuration} s`}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-white leading-snug">{idea.title}</p>
                    <p className="text-[11px] text-[#CBD1E0] mt-1 leading-relaxed">
                      {idea.concept}
                    </p>
                  </div>

                  <div className="text-[10px] text-[#7D8499] truncate">
                    Ropa: {OUTFIT_LABEL[idea.outfit] || idea.outfit} · {atmLabel} · fantasma{' '}
                    {idea.ghostColor || 'dorado'}
                  </div>

                  {/* Full ~40s ElevenLabs Script Preview + 1-click Copy */}
                  {idea.script && (
                    <div className="rounded-lg bg-[#0D0F15] border border-white/[0.08] overflow-hidden">
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                          className="flex items-center gap-1 text-[10px] font-medium text-[#CBD1E0] hover:text-white"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          Guion completo para ElevenLabs
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyScript(idea.script, idx)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.07] hover:bg-white/[0.14] text-[10px] font-medium text-white transition-colors"
                        >
                          {copiedIdx === idx ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copiar
                            </>
                          )}
                        </button>
                      </div>
                      <div className="px-2.5 py-2 text-[11px] text-[#D7DBE6] leading-relaxed">
                        {isExpanded ? (
                          idea.script
                        ) : (
                          <p className="line-clamp-3">{idea.script}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Verified clickable real web sources */}
                  {sources.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] text-[#7D8499]">Fuentes reales:</span>
                      <div className="flex flex-col gap-1">
                        {sources.map((src, sIdx) => (
                          <a
                            key={`${src.url}_${sIdx}`}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-[10px] text-[#7DD3FC] hover:text-[#BAE6FD] truncate transition-colors"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={buildingIdx !== null || buildingDirect}
                    onClick={() => buildAndApply(idea, idx)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#FF4D4D] hover:bg-[#FF6161] disabled:opacity-50 text-xs font-semibold text-white transition-colors"
                  >
                    {isBuilding ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Montando planos…
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3.5 h-3.5" />
                        Montar este Short ({targetDuration}s)
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <hr className="border-white/[0.07]" />
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <BookmarkCheck className="w-3.5 h-3.5 text-[#FF6B6B]" />
            <h4 className="text-xs font-semibold text-white">Recetas visuales guardadas</h4>
          </div>
          <span className="text-[10px] text-[#8F95A8] tabular-nums">{skills.length}</span>
        </div>

        {skills.length === 0 ? (
          <p className="text-[11px] text-[#737A8E] leading-relaxed">
            Al montar tu primer video aquí se guarda su paleta Cine Perfil para reutilizarla.
          </p>
        ) : (
          <div className="space-y-2">
            {skills.map((sk) => {
              const active = sk.id === activeSkillId;
              return (
                <div
                  key={sk.id}
                  className={`p-2.5 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#1D212C] border-[#FF4D4D]/65'
                      : 'bg-[#141720] border-white/[0.07] hover:border-white/[0.18]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSkill(sk)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: sk.colorA }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 -ml-3 border border-[#141720]"
                          style={{ backgroundColor: sk.colorB }}
                        />
                        <p className="text-xs font-semibold text-white truncate">{sk.name}</p>
                      </div>
                      <p className="text-[10px] text-[#8F95A8] mt-1 truncate">
                        {sk.atmosphere || 'hollywood'} · fantasma {sk.ghostColor || 'dorado'}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSkill(sk.id)}
                      title="Eliminar receta"
                      className="p-1.5 rounded-md text-[#737A8E] hover:text-[#FF6B6B] hover:bg-white/[0.06] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {active && (
                    <div className="mt-2 pt-2 border-t border-white/[0.07] flex items-center justify-between text-[10px] text-[#FFD447]">
                      <span>Activa para el próximo video</span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
