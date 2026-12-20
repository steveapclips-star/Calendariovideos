import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, FileText, Lock, Plus, Trash2, Unlock } from 'lucide-react';
import {
  CameraMode,
  CharacterEmotion,
  CharacterPose,
  SceneProp,
  SpeakerRole,
  StoryBackdrop,
  StoryScene,
  StorySettings,
  TransitionMode,
} from '../types/studio';
import { getTotalStoryDuration } from '../engine/storyRenderer';
import { MESSI_PACK_OPTIONS } from '../engine/scenePacks/messiPack';

const EMOTIONS: { id: CharacterEmotion; label: string }[] = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'feliz', label: 'Feliz' },
  { id: 'sorprendido', label: 'Sorpresa' },
  { id: 'pensando', label: 'Pensando' },
  { id: 'enojado', label: 'Enojado' },
  { id: 'triste', label: 'Triste' },
];

const POSES: { id: CharacterPose; label: string }[] = [
  { id: 'idle', label: 'Quieto' },
  { id: 'hablar', label: 'Hablar' },
  { id: 'senalar', label: 'Señalar' },
  { id: 'celebrar', label: 'Celebrar' },
  { id: 'sorpresa', label: 'Sorpresa' },
  { id: 'pensar', label: 'Pensar' },
  { id: 'brazos_cruzados', label: 'Brazos cruzados' },
  { id: 'entregar', label: 'Entregar' },
  { id: 'caminar', label: 'Caminar' },
];

const PROPS: { id: SceneProp; label: string }[] = [
  { id: 'ninguno', label: 'Ninguno' },
  { id: 'balon', label: 'Balón' },
  { id: 'trofeo', label: 'Trofeo' },
  { id: 'dinero', label: 'Dinero' },
  { id: 'contrato', label: 'Contrato' },
  { id: 'corona', label: 'Corona' },
  { id: 'reloj', label: 'Reloj' },
  { id: 'telefono', label: 'Teléfono' },
  { id: 'microfono', label: 'Micrófono' },
  { id: 'grafico', label: 'Gráfico' },
  { id: 'corazon_roto', label: 'Corazón roto' },
  { id: 'llave', label: 'Llave' },
  { id: 'maletin', label: 'Maletín' },
  { id: 'estrella', label: 'Estrella' },
  { id: 'fuego', label: 'Fuego' },
];

const CAMERAS: { id: CameraMode; label: string }[] = [
  { id: 'zoom-in', label: 'Zoom In' },
  { id: 'zoom-out', label: 'Zoom Out' },
  { id: 'punch-zoom', label: 'Punch Zoom' },
  { id: 'impacto', label: 'Impacto' },
  { id: 'paneo-izq', label: 'Paneo izq.' },
  { id: 'paneo-der', label: 'Paneo der.' },
  { id: 'enfoqueA', label: 'Enfoque A' },
  { id: 'enfoqueB', label: 'Enfoque B' },
  { id: 'zoom', label: 'Zoom suave' },
  { id: 'normal', label: 'Respirar' },
];

const TRANSITIONS: { id: TransitionMode; label: string }[] = [
  { id: 'corte', label: 'Corte' },
  { id: 'fundido', label: 'Fundido' },
  { id: 'flash', label: 'Flash' },
  { id: 'barrido', label: 'Barrido' },
];

const BACKDROPS: { id: StoryBackdrop; label: string }[] = [
  { id: 'ventana_lluvia', label: 'Ventana con lluvia' },
  { id: 'puerta_luz', label: 'Puerta con haz de luz' },
  { id: 'espejo_noche', label: 'Espejo nocturno' },
  { id: 'alfombra_roja', label: 'Alfombra roja' },
  { id: 'penthouse', label: 'Penthouse noche' },
  { id: 'mesa_cena', label: 'Mesa con lámpara' },
  { id: 'cama_telefono', label: 'Cama y celular' },
  { id: 'escritorio_noche', label: 'Escritorio noche' },
  { id: 'mochila_peso', label: 'Mochila de peso' },
  { id: 'estadio', label: 'Estadio nocturno' },
  { id: 'vestuario', label: 'Vestuario pro' },
  { id: 'rueda_prensa', label: 'Rueda de prensa' },
  { id: 'podio', label: 'Podio con confeti' },
  { id: 'avion_privado', label: 'Avión privado' },
  { id: 'cancha_noche', label: 'Cancha de barrio' },
  { id: 'escenario', label: 'Escenario / Gala' },
  { id: 'balcon', label: 'Balcón atardecer' },
  { id: 'mansion', label: 'Mansión dorada' },
  { id: 'cafe', label: 'Café con luces' },
  { id: 'oficina', label: 'Oficina nocturna' },
  { id: 'sala', label: 'Sala cálida' },
  { id: 'cocina', label: 'Cocina' },
  { id: 'celda', label: 'Interrogatorio' },
  { id: 'calle', label: 'Calle atardecer' },
];

const CINE_SHOT_OPTIONS: { id: StoryBackdrop; label: string }[] = [
  { id: 'ventana_lluvia', label: 'Ventana lluviosa (cierre)' },
  { id: 'puerta_luz', label: 'Puerta abierta con luz' },
  { id: 'espejo_noche', label: 'Espejo nocturno + eco' },
  { id: 'estadio', label: 'Estadio nocturno (cancha)' },
  { id: 'cancha_noche', label: 'Cancha de barrio' },
  { id: 'podio', label: 'Podio con trofeo' },
  { id: 'escenario', label: 'Escenario de concierto' },
  { id: 'alfombra_roja', label: 'Alfombra roja / Flashes' },
  { id: 'penthouse', label: 'Penthouse con ciudad' },
  { id: 'calle', label: 'Calle al atardecer' },
  { id: 'mesa_cena', label: 'Mesa bajo lámpara' },
  { id: 'cama_telefono', label: 'Cama con celular' },
  { id: 'escritorio_noche', label: 'Escritorio de obsesión' },
  { id: 'mochila_peso', label: 'Caminata con peso' },
  { id: 'vestuario', label: 'Habitación con luna' },
  { id: 'mansion', label: 'Espejo con reflejo' },
  { id: 'rueda_prensa', label: 'Chat de cristal' },
  { id: 'cafe', label: 'Sofá + cambio de foco' },
  { id: 'celda', label: 'Calle lluviosa + paraguas' },
];

const PIXEL_PROPS = [
  { id: '?', label: 'Pregunta' },
  { id: '!', label: 'Alerta' },
  { id: 'idea', label: 'Idea' },
  { id: 'reloj', label: 'Reloj' },
  { id: 'corazon', label: 'Corazón' },
  { id: 'rayo', label: 'Rayo' },
];

const TRAFFIC_PHASES = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'giro', label: 'Giro rojo' },
  { id: 'cruce', label: 'Cruce' },
  { id: 'veredicto', label: 'Veredicto' },
];

const MAP_FOCUSES = [
  { id: 'chile', label: 'País completo' },
  { id: 'andes', label: 'Cordillera' },
  { id: 'patagonia', label: 'Sur / Patagonia' },
  { id: 'mundo', label: 'Vista amplia' },
];

interface SceneEditorPanelProps {
  story: StorySettings;
  activeSceneIndex: number;
  onChangeStory: (next: StorySettings) => void;
  onJumpToScene: (index: number) => void;
}

export const SceneEditorPanel: React.FC<SceneEditorPanelProps> = ({
  story,
  activeSceneIndex,
  onChangeStory,
  onJumpToScene,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(activeSceneIndex);
  const [durationLocked, setDurationLocked] = useState<boolean>(true);
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    setSelectedIdx(activeSceneIndex);
  }, [activeSceneIndex]);

  const safeIdx = Math.min(selectedIdx, Math.max(0, story.scenes.length - 1));
  const scene = story.scenes[safeIdx];
  const totalDur = getTotalStoryDuration(story);

  const selectAndJump = (idx: number) => {
    setSelectedIdx(idx);
    onJumpToScene(idx);
  };

  const updateScene = (idx: number, patch: Partial<StoryScene>) => {
    const nextScenes = story.scenes.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChangeStory({ ...story, scenes: nextScenes });
  };

  const handleCopyNarration = async () => {
    const text = story.scenes
      .map((s) => (s.narration || s.headline.replace(/\*/g, '')).trim())
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleAddScene = () => {
    const template = scene || {
      id: `sc_${Date.now()}`,
      duration: 4,
      headline: 'Nueva *escena*',
      subline: 'Añade tu siguiente giro',
      bubble: '',
      narration: '',
      speaker: 'narrador' as SpeakerRole,
      emotionA: 'neutral' as CharacterEmotion,
      emotionB: 'neutral' as CharacterEmotion,
      poseA: 'idle' as CharacterPose,
      poseB: 'idle' as CharacterPose,
      prop: 'ninguno' as SceneProp,
      camera: 'zoom' as CameraMode,
      transition: 'corte' as TransitionMode,
      backdrop: 'estadio' as StoryBackdrop,
    };
    const nextScene: StoryScene = {
      ...template,
      id: `sc_${Date.now()}`,
      headline: 'Siguiente *giro* clave',
      subline: 'Edita este subtítulo',
      narration: '',
      bubble: '',
    };
    const nextScenes = [...story.scenes, nextScene];
    onChangeStory({ ...story, scenes: nextScenes });
    selectAndJump(nextScenes.length - 1);
  };

  const handleDuplicate = (idx: number) => {
    const clone: StoryScene = { ...story.scenes[idx], id: `sc_${Date.now()}` };
    const nextScenes = [
      ...story.scenes.slice(0, idx + 1),
      clone,
      ...story.scenes.slice(idx + 1),
    ];
    onChangeStory({ ...story, scenes: nextScenes });
    selectAndJump(idx + 1);
  };

  const handleDelete = (idx: number) => {
    if (story.scenes.length <= 1) return;
    const nextScenes = story.scenes.filter((_, i) => i !== idx);
    onChangeStory({ ...story, scenes: nextScenes });
    selectAndJump(Math.max(0, idx - 1));
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= story.scenes.length) return;
    const copy = [...story.scenes];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChangeStory({ ...story, scenes: copy });
    selectAndJump(target);
  };

  if (!scene) return null;

  return (
    <div className="flex flex-col h-full overflow-y-auto px-4 py-4 space-y-5">
      {/* Header summary & actions */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-white">Guion por escenas</h3>
          <p className="text-[11px] text-[#8F95A8] tabular-nums mt-0.5">
            {story.scenes.length} escenas · {totalDur.toFixed(1)} s totales
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyNarration}
            title="Copiar guion limpio listo para ElevenLabs"
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[11px] font-medium text-[#D7DBE6] transition-colors"
          >
            {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <FileText className="w-3.5 h-3.5" />}
            {copiedScript ? 'Copiado' : 'ElevenLabs'}
          </button>
          <button
            type="button"
            onClick={handleAddScene}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#C8FF00] hover:bg-[#D8FF3D] text-[11px] font-bold text-[#09090B] whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Escena
          </button>
        </div>
      </div>

      {/* Compact scrollable scene list for 10-12 scenes */}
      <div className="max-h-[210px] overflow-y-auto pr-1 space-y-1.5">
        {story.scenes.map((sc, idx) => {
          const isSelected = idx === safeIdx;
          const isPlayingNow = idx === activeSceneIndex;
          const cleanHead = sc.headline.replace(/\*/g, '');
          return (
            <div
              key={sc.id}
              onClick={() => selectAndJump(idx)}
              className={`group flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[#171A11] border-[#C8FF00]/80 text-white'
                  : 'bg-[#141418] border-[#232329] text-[#B8BECE] hover:border-white/[0.16]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-md text-[11px] font-mono-code font-bold flex items-center justify-center shrink-0 tabular-nums ${
                  isPlayingNow ? 'bg-[#C8FF00] text-[#09090B]' : 'bg-white/[0.08] text-[#D7DBE6]'
                }`}
              >
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate text-white">{cleanHead || 'Sin título'}</p>
                <p className="text-[10px] text-[#8F95A8] tabular-nums truncate">
                  {sc.duration.toFixed(1)} s · {sc.backdrop} · {sc.camera}
                </p>
              </div>
              <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 shrink-0">
                <button
                  type="button"
                  title="Subir"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMove(idx, -1);
                  }}
                  disabled={idx === 0}
                  className="p-1 rounded hover:bg-white/[0.08] disabled:opacity-25 text-[#9BA1B4]"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Bajar"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMove(idx, 1);
                  }}
                  disabled={idx === story.scenes.length - 1}
                  className="p-1 rounded hover:bg-white/[0.08] disabled:opacity-25 text-[#9BA1B4]"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Duplicar"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDuplicate(idx);
                  }}
                  className="p-1 rounded hover:bg-white/[0.08] text-[#9BA1B4]"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Eliminar"
                  disabled={story.scenes.length <= 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(idx);
                  }}
                  className="p-1 rounded hover:bg-white/[0.08] disabled:opacity-25 text-[#9BA1B4] hover:text-[#FF6B6B]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <hr className="border-white/[0.07]" />

      {/* Active Scene Inspector */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-white">Editando escena {safeIdx + 1}</h4>
          <span className="text-[11px] font-mono-code tabular-nums text-[#8F95A8]">
            {scene.duration.toFixed(1)} s
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] text-[#A7AEC0]">Duración de la escena</label>
            <button
              type="button"
              onClick={() => setDurationLocked((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                durationLocked
                  ? 'bg-[#C8FF00]/10 border-[#C8FF00]/40 text-[#C8FF00]'
                  : 'bg-white/[0.06] border-white/[0.14] text-[#D4D4D8]'
              }`}
              title={
                durationLocked
                  ? 'Desbloquear para ajustar duración de esta escena'
                  : 'Bloquear para proteger el sincronizado con el audio'
              }
            >
              {durationLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              {durationLocked ? 'Bloqueada' : 'Libre'}
            </button>
          </div>
          <input
            type="range"
            min={1.2}
            max={12}
            step={0.1}
            disabled={durationLocked}
            value={scene.duration}
            onChange={(e) => updateScene(safeIdx, { duration: Number(e.target.value) })}
            className={`studio-slider ${durationLocked ? 'opacity-40 cursor-not-allowed' : ''}`}
          />
          <p className="text-[10px] text-[#71717A]">
            {durationLocked
              ? 'Editar texto, fondo, cámara, pose o prop solo cambia esta escena y deja intactas las demás.'
              : 'Duración desbloqueada: ajustar este tiempo desplazará el inicio de las escenas siguientes.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] text-[#A7AEC0]">Título en pantalla</label>
            <span className="text-[10px] text-[#7A8094]">*resaltado*</span>
          </div>
          <input
            type="text"
            value={scene.headline}
            onChange={(e) => updateScene(safeIdx, { headline: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] text-[#A7AEC0]">Subtítulo de apoyo</label>
          <input
            type="text"
            value={scene.subline}
            onChange={(e) => updateScene(safeIdx, { subline: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] text-[#A7AEC0]">Guion de voz en off (para grabar)</label>
          <textarea
            rows={2}
            value={scene.narration || ''}
            placeholder="Frase exacta que leerás en esta escena…"
            onChange={(e) => updateScene(safeIdx, { narration: e.target.value })}
            className="w-full resize-none px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white placeholder-[#5D6478] focus:outline-none focus:border-[#FF4D4D]/70"
          />
        </div>

        {(story.style === 'dilema' || story.style === 'cine_perfil' || story.style === 'pixel') && (
          <>
            <div className="space-y-1.5">
              <label className="text-[11px] text-[#A7AEC0]">Globo de diálogo</label>
              <input
                type="text"
                value={scene.bubble}
                placeholder="Déjalo vacío si no hay globo"
                onChange={(e) => updateScene(safeIdx, { bubble: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white placeholder-[#5D6478] focus:outline-none focus:border-[#FF4D4D]/70"
              />
            </div>

            {(story.style === 'dilema' || story.style === 'cine_perfil') && (
              <>
                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#A7AEC0]">Quién habla</label>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0D0F14] border border-white/[0.08]">
                    {([
                      { id: 'A', label: story.nameA || 'A' },
                      { id: 'B', label: story.nameB || 'B' },
                      { id: 'narrador', label: 'Narrador' },
                    ] as { id: SpeakerRole; label: string }[]).map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => updateScene(safeIdx, { speaker: sp.id })}
                        className={`py-1.5 rounded-md text-[11px] font-medium truncate transition-colors ${
                          scene.speaker === sp.id
                            ? 'bg-[#222634] text-white'
                            : 'text-[#8F95A8] hover:text-white'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#A7AEC0]">Emoción {story.nameA || 'A'}</label>
                    <select
                      value={scene.emotionA}
                      onChange={(e) => updateScene(safeIdx, { emotionA: e.target.value as CharacterEmotion })}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
                    >
                      {EMOTIONS.map((em) => (
                        <option key={em.id} value={em.id}>{em.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#A7AEC0]">Emoción {story.nameB || 'B'}</label>
                    <select
                      value={scene.emotionB}
                      onChange={(e) => updateScene(safeIdx, { emotionB: e.target.value as CharacterEmotion })}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
                    >
                      {EMOTIONS.map((em) => (
                        <option key={em.id} value={em.id}>{em.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#A7AEC0]">Pose {story.nameA || 'A'}</label>
                    <select
                      value={scene.poseA || 'idle'}
                      onChange={(e) => updateScene(safeIdx, { poseA: e.target.value as CharacterPose })}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
                    >
                      {POSES.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#A7AEC0]">Pose {story.nameB || 'B'}</label>
                    <select
                      value={scene.poseB || 'idle'}
                      onChange={(e) => updateScene(safeIdx, { poseB: e.target.value as CharacterPose })}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
                    >
                      {POSES.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#A7AEC0]">Plano Cine Perfil</label>
                    <select
                      value={scene.backdrop}
                      onChange={(e) => updateScene(safeIdx, { backdrop: e.target.value as StoryBackdrop })}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
                    >
                      <optgroup label="Especial Messi (8 nuevos)">
                        {MESSI_PACK_OPTIONS.map((b) => (
                          <option key={b.id} value={b.id}>{b.label}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Escenarios clásicos">
                        {CINE_SHOT_OPTIONS.map((b) => (
                          <option key={b.id} value={b.id}>{b.label}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#A7AEC0]">Objeto central</label>
                    <select
                      value={scene.prop || 'ninguno'}
                      onChange={(e) => updateScene(safeIdx, { prop: e.target.value as SceneProp })}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
                    >
                      {PROPS.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {story.style === 'pixel' && (
          <div className="space-y-1.5">
            <label className="text-[11px] text-[#A7AEC0]">Icono flotante</label>
            <div className="grid grid-cols-3 gap-1.5">
              {PIXEL_PROPS.map((pp) => (
                <button
                  key={pp.id}
                  type="button"
                  onClick={() => updateScene(safeIdx, { propIcon: pp.id })}
                  className={`py-1.5 px-2 rounded-md border text-[11px] transition-colors ${
                    (scene.propIcon || '?') === pp.id
                      ? 'bg-[#222634] border-white/30 text-white font-medium'
                      : 'bg-[#0D0F14] border-white/[0.06] text-[#9BA1B4] hover:text-white'
                  }`}
                >
                  {pp.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {story.style === 'trafico' && (
          <>
            <div className="space-y-1.5">
              <label className="text-[11px] text-[#A7AEC0]">Etiqueta destacada</label>
              <input
                type="text"
                value={scene.highlightTag || ''}
                onChange={(e) => updateScene(safeIdx, { highlightTag: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {TRAFFIC_PHASES.map((ph) => (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => updateScene(safeIdx, { trafficPhase: ph.id as StoryScene['trafficPhase'] })}
                  className={`py-1.5 rounded-md border text-[11px] transition-colors ${
                    (scene.trafficPhase || 'inicio') === ph.id
                      ? 'bg-[#222634] border-white/30 text-white font-medium'
                      : 'bg-[#0D0F14] border-white/[0.06] text-[#9BA1B4] hover:text-white'
                  }`}
                >
                  {ph.label}
                </button>
              ))}
            </div>
          </>
        )}

        {story.style === 'mapa' && (
          <>
            <div className="space-y-1.5">
              <label className="text-[11px] text-[#A7AEC0]">Dato flotante</label>
              <input
                type="text"
                value={scene.highlightTag || ''}
                onChange={(e) => updateScene(safeIdx, { highlightTag: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {MAP_FOCUSES.map((mf) => (
                <button
                  key={mf.id}
                  type="button"
                  onClick={() => updateScene(safeIdx, { mapFocus: mf.id as StoryScene['mapFocus'] })}
                  className={`py-1.5 rounded-md border text-[11px] transition-colors ${
                    (scene.mapFocus || 'chile') === mf.id
                      ? 'bg-[#222634] border-white/30 text-white font-medium'
                      : 'bg-[#0D0F14] border-white/[0.06] text-[#9BA1B4] hover:text-white'
                  }`}
                >
                  {mf.label}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] text-[#A7AEC0]">Cámara</label>
            <select
              value={scene.camera}
              onChange={(e) => updateScene(safeIdx, { camera: e.target.value as CameraMode })}
              className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
            >
              {CAMERAS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] text-[#A7AEC0]">Transición</label>
            <select
              value={scene.transition || 'corte'}
              onChange={(e) => updateScene(safeIdx, { transition: e.target.value as TransitionMode })}
              className="w-full px-2.5 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#FF4D4D]/70"
            >
              {TRANSITIONS.map((tr) => (
                <option key={tr.id} value={tr.id}>{tr.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>
    </div>
  );
};
