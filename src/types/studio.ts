export type ParamType = 'range' | 'text' | 'toggle' | 'select';

export interface ParamOption {
  label: string;
  value: string;
}

export interface TemplateParam {
  key: string;
  label: string;
  type: ParamType;
  defaultValue: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: ParamOption[];
  description?: string;
}

export type ParamValues = Record<string, number | string | boolean>;

export interface ColorPalette {
  id: string;
  name: string;
  background: string;
  surface: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
}

export type MusicalScaleId = 'pentatonica' | 'mayor' | 'menor' | 'kalimba' | 'espacial';
export type SynthTimbreId = 'marimba' | 'cristal' | 'pulso' | 'campana';

export interface AudioConfig {
  enabled: boolean;
  scale: MusicalScaleId;
  timbre: SynthTimbreId;
  volume: number; // 0 to 1
  subtleBeat: boolean;
  bpm: number;
  sfxEnabled?: boolean;
  voiceVolume?: number; // 0 to 1
  autoNarrate?: boolean; // Browser Web Speech API Spanish preview voice
}

export interface NoteEvent {
  time: number;
  noteIndex: number;
  velocity: number;
  duration?: number;
  kind?: 'note' | 'whoosh' | 'pop' | 'ding';
}

export type StoryStyleId = 'cine_perfil' | 'dilema' | 'pixel' | 'trafico' | 'mapa';

export type CharacterStyleId = 'cine_perfil' | 'editorial' | 'monigote' | 'silueta' | 'pixel';
export type EyeStyleId = 'punto' | 'pildora' | 'minimo' | 'ninguno';
export type OutlineWeightId = 'ninguno' | 'fino' | 'medio' | 'grueso';
export type BodyProportionId = 'compacto' | 'estilizado' | 'alto';
export type LightingMoodId = 'dramatico' | 'estadio' | 'calido' | 'nocturno' | 'limpio';
export type CineAtmosphereId = 'melancolico' | 'hollywood' | 'ciencia' | 'tension' | 'amanecer';
export type GhostColorId = 'violeta' | 'dorado' | 'cian';
export type ContentPillarId = 'habitos_famosos' | 'trampas_mente' | 'mentes_extremas' | 'dilema_tu';
export type ScriptToneId =
  | 'viral_curioso'
  | 'gracioso_absurdo'
  | 'tenso_impactante'
  | 'epico_fama';

export interface IdeaSource {
  title: string;
  url: string;
}

export type OutfitArchetype = 'novela' | 'futbol' | 'casual' | 'ejecutivo' | 'gala';

export type CharacterEmotion =
  | 'neutral'
  | 'feliz'
  | 'sorprendido'
  | 'enojado'
  | 'triste'
  | 'pensando';

export type CharacterPose =
  | 'idle'
  | 'hablar'
  | 'senalar'
  | 'celebrar'
  | 'sorpresa'
  | 'pensar'
  | 'caminar'
  | 'brazos_cruzados'
  | 'entregar';

export type SceneProp =
  | 'ninguno'
  | 'balon'
  | 'trofeo'
  | 'dinero'
  | 'contrato'
  | 'corona'
  | 'reloj'
  | 'telefono'
  | 'microfono'
  | 'grafico'
  | 'corazon_roto'
  | 'llave'
  | 'maletin'
  | 'estrella'
  | 'fuego';

export type CameraMode =
  | 'normal'
  | 'zoom'
  | 'zoom-in'
  | 'zoom-out'
  | 'punch-zoom'
  | 'enfoqueA'
  | 'enfoqueB'
  | 'impacto'
  | 'paneo-izq'
  | 'paneo-der';

export type TransitionMode = 'corte' | 'fundido' | 'flash' | 'barrido';

export type StoryBackdrop =
  | 'estadio'
  | 'vestuario'
  | 'rueda_prensa'
  | 'podio'
  | 'avion_privado'
  | 'cancha_noche'
  | 'escenario'
  | 'mansion'
  | 'balcon'
  | 'cafe'
  | 'sala'
  | 'oficina'
  | 'cocina'
  | 'celda'
  | 'calle'
  | 'alfombra_roja'
  | 'penthouse'
  | 'mesa_cena'
  | 'cama_telefono'
  | 'escritorio_noche'
  | 'mochila_peso'
  | 'ventana_lluvia'
  | 'puerta_luz'
  | 'espejo_noche'
  | 'messi_consultorio'
  | 'messi_rosario_noche'
  | 'messi_porton_river'
  | 'messi_cafe_servilleta'
  | 'messi_aeropuerto'
  | 'messi_camp_nou'
  | 'messi_mundial_podio'
  | 'messi_mural_amanecer';

export type SpeakerRole = 'narrador' | 'A' | 'B';

export interface CharacterRenderConfig {
  characterStyle: CharacterStyleId;
  eyeStyle: EyeStyleId;
  outlineWeight: OutlineWeightId;
  bodyProportion: BodyProportionId;
  lightingMood: LightingMoodId;
  outfit: OutfitArchetype;
}

export interface StoryScene {
  id: string;
  startTime?: number;
  duration: number;
  headline: string; // Supports *palabra* highlight markers
  subline: string;
  bubble: string;
  narration?: string; // Voiceover script line for this scene
  speaker: SpeakerRole;
  emotionA: CharacterEmotion;
  emotionB: CharacterEmotion;
  poseA?: CharacterPose;
  poseB?: CharacterPose;
  prop?: SceneProp;
  camera: CameraMode;
  transition?: TransitionMode;
  backdrop: StoryBackdrop;
  propIcon?: string;
  highlightTag?: string;
  mapFocus?: 'chile' | 'andes' | 'mundo' | 'patagonia';
  trafficPhase?: 'inicio' | 'giro' | 'cruce' | 'veredicto';
  wordTimings?: [number, number][];
}

export interface StorySettings {
  style: StoryStyleId;
  characterStyle?: CharacterStyleId;
  eyeStyle?: EyeStyleId;
  outlineWeight?: OutlineWeightId;
  bodyProportion?: BodyProportionId;
  lightingMood?: LightingMoodId;
  outfit?: OutfitArchetype;
  nameA: string;
  nameB: string;
  colorA: string;
  colorB: string;
  skinColorA?: string;
  skinColorB?: string;
  hairColorA?: string;
  hairColorB?: string;
  eyeColorA?: string;
  eyeColorB?: string;
  jerseyNumberA?: string;
  showNameBadges?: boolean;
  atmosphere?: CineAtmosphereId;
  ghostColor?: GhostColorId;
  tone?: ScriptToneId;
  captionGlow?: boolean;
  cineBlurIntensity?: number; // 0 to 1.5
  visualDirection?: string;
  captionPosition: 'arriba' | 'centro';
  showVignette: boolean;
  scenes: StoryScene[];
}

export interface ThemeSkill {
  id: string;
  name: string;
  niche: string;
  description: string;
  style: StoryStyleId;
  characterStyle?: CharacterStyleId;
  eyeStyle?: EyeStyleId;
  outlineWeight?: OutlineWeightId;
  bodyProportion?: BodyProportionId;
  lightingMood?: LightingMoodId;
  outfit: OutfitArchetype;
  defaultBackdrop: StoryBackdrop;
  nameA: string;
  nameB: string;
  colorA: string;
  colorB: string;
  skinColorA?: string;
  skinColorB?: string;
  hairColorA: string;
  hairColorB: string;
  eyeColorA: string;
  eyeColorB: string;
  jerseyNumberA?: string;
  paletteBackground: string;
  paletteSecondary: string;
  narrativeFormula: string[];
  toneGuide: string;
  atmosphere?: CineAtmosphereId;
  ghostColor?: GhostColorId;
  tone?: ScriptToneId;
  visualDirection?: string;
  referenceImages?: string[]; // Compressed data URLs for visual reference
  createdAt: number;
}

export interface ShortIdea {
  title: string;
  hook: string;
  concept: string;
  script: string; // Full ~40s continuous script (115–130 words) ready for ElevenLabs
  tone: ScriptToneId;
  sources?: IdeaSource[];
  style: StoryStyleId;
  characterStyle?: CharacterStyleId;
  atmosphere?: CineAtmosphereId;
  ghostColor?: GhostColorId;
  pillar?: ContentPillarId;
  outfit: OutfitArchetype;
  backdrop: StoryBackdrop;
  skillName: string;
}

export interface YouTubePack {
  title: string;
  description: string;
  tags: string[];
  pinnedComment: string;
}

export interface AnimationTemplate {
  id: string;
  name: string;
  kind: 'story' | 'visual';
  category: string;
  description: string;
  defaultDuration: number;
  defaultPaletteId: string;
  defaultAudio: AudioConfig;
  params: TemplateParam[];
  code: string;
  storyDefaults?: StorySettings;
}

export interface SavedProject {
  id: string;
  name: string;
  kind: 'story' | 'visual';
  templateId: string;
  updatedAt: number;
  duration: number;
  paletteId: string;
  params: ParamValues;
  audio: AudioConfig;
  code: string;
  story?: StorySettings;
  youtubePack?: YouTubePack;
}

export interface RenderContextInfo {
  w: number;
  h: number;
  t: number;
  dt: number;
  frame: number;
  duration: number;
  progress: number;
  params: ParamValues;
  palette: ColorPalette;
  state: Record<string, any>;
  rand: (seed: number) => number;
  playNote: (noteIndex: number, velocity?: number, duration?: number, kind?: NoteEvent['kind']) => void;
}

export interface VoiceoverTrack {
  name: string;
  duration: number;
  buffer: AudioBuffer;
  objectUrl: string;
  peaks?: number[];
  audioBase64?: string;
  mimeType?: string;
  transcript?: string;
}

export type ExportResolution = '1080p' | '720p';
export type ExportFps = 30 | 60;
export type ExportQuality = 'alta' | 'media';

export interface ExportOptions {
  resolution: ExportResolution;
  fps: ExportFps;
  duration: number;
  quality: ExportQuality;
  includeAudio: boolean;
  filename: string;
}

export interface ExportProgress {
  phase: 'preparing' | 'rendering' | 'audio' | 'encoding' | 'done' | 'cancelled' | 'error';
  percent: number;
  currentFrame: number;
  totalFrames: number;
  message: string;
  formatLabel: 'MP4 (H.264)' | 'WebM' | 'MP4 (MediaRecorder)';
  elapsedSec: number;
  etaSec: number;
  error?: string;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  hasAudio: boolean;
  sizeBytes: number;
  width: number;
  height: number;
  fps: number;
  duration: number;
}

export type WorkspaceView = 'calendario' | 'resumen' | 'estudio' | 'analisis';

export type DayStatus = 'idea' | 'audio' | 'listo' | 'publicado';

export type AnalyticsVerdict = 'prueba' | 'repetir' | 'descartar';

export interface YouTubeMetrics {
  url?: string;
  views?: number;
  stayedToWatchPct?: number; // Viewed vs. Swiped Away %
  avgViewDurationSec?: number; // Average view duration (s)
  avgPercentViewed?: number; // Average percentage viewed %
  likes?: number;
  comments?: number;
  subsGained?: number;
  retentionImage?: string; // Compressed data URL (local only, never uploaded to Supabase)
}

export interface TikTokMetrics {
  url?: string;
  views?: number;
  totalPlayTime?: string; // e.g. "12h 40m"
  avgWatchTimeSec?: number; // Average watch time (s)
  fullVideoPct?: number; // Watched full video %
  likes?: number;
  comments?: number;
  saves?: number;
  shares?: number;
  newFollowers?: number;
  retentionImage?: string; // Compressed data URL (local only, never uploaded to Supabase)
}

export interface InstagramMetrics {
  url?: string;
  views?: number; // Includes replays
  skipRatePct?: number; // % skipping in first 3 s
  totalWatchTime?: string; // e.g. "8h 15m"
  avgWatchTimeSec?: number; // Average watch time (s)
  likes?: number;
  comments?: number;
  saves?: number;
  shares?: number; // Shares / Sends
  followers?: number;
  retentionImage?: string; // Compressed data URL (local only, never uploaded to Supabase)
}

export interface VideoAnalytics {
  youtube: YouTubeMetrics;
  tiktok: TikTokMetrics;
  instagram: InstagramMetrics;
  verdict: AnalyticsVerdict;
  notes: string;
  updatedAt?: number;
}

export interface DescriptionPack {
  short: string;
  medium: string;
  long: string;
  hashtags: string[];
}

export interface CalendarAudioMeta {
  name: string;
  duration: number;
  trimmedSeconds?: number;
  syncedAt: number;
}

export interface CalendarDay {
  day: number; // 1 to 30
  id: string;
  title: string;
  hook: string;
  concept: string;
  script: string;
  pillar: ContentPillarId;
  tone: ScriptToneId;
  status: DayStatus;
  targetDuration: number;
  outfit: OutfitArchetype;
  scenePackId?: string;
  backdrop: StoryBackdrop;
  atmosphere: CineAtmosphereId;
  ghostColor: GhostColorId;
  descriptions: DescriptionPack;
  story: StorySettings;
  sources?: IdeaSource[];
  audioMeta?: CalendarAudioMeta;
  analytics?: VideoAnalytics;
  updatedAt: number;
}

export interface MonthPlan {
  id: string;
  label: string; // e.g. "Diciembre 2026"
  year: number;
  month: number; // 0-11
  topic: string;
  tone: ScriptToneId;
  atmosphere: CineAtmosphereId;
  ghostColor: GhostColorId;
  createdAt: number;
  days: CalendarDay[];
}

