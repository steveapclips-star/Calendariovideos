import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  BIBLIA_DESCRIPCIONES_PROMPT,
  BIBLIA_ESCENAS_PROMPT,
  BIBLIA_GUION_PROMPT,
  BIBLIA_SISTEMA_DIRECTOR,
  BIBLIA_SISTEMA_GUIONISTA,
} from './biblia_trazo9/reglasGenerador.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio transcription requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(express.json({ limit: '25mb' }));

const BACKDROP_ENUM = [
  'estadio',
  'vestuario',
  'rueda_prensa',
  'podio',
  'avion_privado',
  'cancha_noche',
  'escenario',
  'mansion',
  'balcon',
  'cafe',
  'sala',
  'oficina',
  'cocina',
  'celda',
  'calle',
  'alfombra_roja',
  'penthouse',
  'mesa_cena',
  'cama_telefono',
  'escritorio_noche',
  'mochila_peso',
  'ventana_lluvia',
  'puerta_luz',
  'espejo_noche',
];

const POSE_ENUM = [
  'idle',
  'hablar',
  'senalar',
  'celebrar',
  'sorpresa',
  'pensar',
  'caminar',
  'brazos_cruzados',
  'entregar',
];

const PROP_ENUM = [
  'ninguno',
  'balon',
  'trofeo',
  'dinero',
  'contrato',
  'corona',
  'reloj',
  'telefono',
  'microfono',
  'grafico',
  'corazon_roto',
  'llave',
  'maletin',
  'estrella',
  'fuego',
];

const CAMERA_ENUM = [
  'normal',
  'zoom',
  'zoom-in',
  'zoom-out',
  'punch-zoom',
  'enfoqueA',
  'enfoqueB',
  'impacto',
  'paneo-izq',
  'paneo-der',
];

const TRANSITION_ENUM = ['corte', 'fundido', 'flash', 'barrido'];

const CHARACTER_STYLE_ENUM = ['cine_perfil', 'editorial', 'monigote', 'silueta', 'pixel'];
const EYE_STYLE_ENUM = ['punto', 'pildora', 'minimo', 'ninguno'];
const OUTLINE_ENUM = ['ninguno', 'fino', 'medio', 'grueso'];
const PROPORTION_ENUM = ['compacto', 'estilizado', 'alto'];
const LIGHTING_ENUM = ['dramatico', 'estadio', 'calido', 'nocturno', 'limpio'];
const OUTFIT_ENUM = ['futbol', 'novela', 'casual', 'ejecutivo', 'gala'];
const ATMOSPHERE_ENUM = ['melancolico', 'hollywood', 'ciencia', 'tension', 'amanecer'];
const GHOST_COLOR_ENUM = ['violeta', 'dorado', 'cian'];
const PILLAR_ENUM = ['habitos_famosos', 'trampas_mente', 'mentes_extremas', 'dilema_tu'];
const TONE_ENUM = ['viral_curioso', 'gracioso_absurdo', 'tenso_impactante', 'epico_fama'];

const TONE_GUIDE: Record<string, string> = {
  viral_curioso:
    'Tono CERCANO / IDENTIFICABLE: habla simple, como si se lo contaras a un amigo, logrando que el espectador diga "ese soy yo". NUNCA uses términos clínicos ni digas "esto en psicología es".',
  gracioso_absurdo:
    'Tono HUMANO / IRÓNICO: arranca con una situación real o incómoda de un famoso, juega con la sonrisa y la sorpresa, y remata con una moraleja de 4 segundos.',
  tenso_impactante:
    'Tono EMOCIONAL / MONTAÑA RUSA: haz sentir tensión, tristeza, rabia y luego alivio o triunfo en el desarrollo, siempre con lenguaje simple y cero jerga.',
  epico_fama:
    'Tono ÉPICO / EMOTIVO: cuenta la historia humana de un ícono (estilo Cristiano), pasando del dolor y las dudas hasta la alegría y la gloria, con moraleja corta de 4 s y CTA de 2 s.',
};

interface GroundedSource {
  title: string;
  url: string;
}

function cleanHostname(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '');
  } catch {
    return 'Fuente web';
  }
}

function extractGroundedSources(interaction: any): GroundedSource[] {
  const seen = new Set<string>();
  const out: GroundedSource[] = [];
  for (const step of interaction?.steps ?? []) {
    if (step?.type !== 'model_output') continue;
    for (const block of step?.content ?? []) {
      if (block?.type !== 'text') continue;
      for (const ann of block?.annotations ?? []) {
        if (ann?.type === 'url_citation' && typeof ann?.url === 'string') {
          const url = ann.url.trim();
          if (!/^https?:\/\//i.test(url)) continue;
          const key = url.split('#')[0].replace(/\/$/, '');
          if (seen.has(key)) continue;
          seen.add(key);
          const rawTitle = typeof ann.title === 'string' ? ann.title.trim() : '';
          out.push({
            title: rawTitle || cleanHostname(url),
            url,
          });
        }
      }
    }
  }
  return out.slice(0, 16);
}

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function normalizeSceneDurations<T extends { duration?: number }>(
  scenes: T[],
  totalSec: number
): (T & { duration: number; startTime: number })[] {
  const safeTotal = Math.max(8, Number(totalSec) || 45);
  const raw = scenes.map((sc) => Math.max(1.2, Number(sc.duration) || 3.5));
  const rawSum = raw.reduce((a, b) => a + b, 0) || 1;
  const scaled = raw.map((d) => Math.max(1.1, Math.round((d / rawSum) * safeTotal * 100) / 100));
  const scaledSum = scaled.reduce((a, b) => a + b, 0);
  const diff = Math.round((safeTotal - scaledSum) * 100) / 100;
  if (scaled.length > 0) {
    scaled[scaled.length - 1] = Math.max(1.0, Math.round((scaled[scaled.length - 1] + diff) * 100) / 100);
  }
  let cursor = 0;
  return scenes.map((sc, i) => {
    const startTime = Math.round(cursor * 100) / 100;
    cursor += scaled[i];
    return { ...sc, startTime, duration: scaled[i] };
  });
}

function extractJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Revisa tu clave de Gemini en Settings > Secrets para usar el generador.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Se alcanzó temporalmente el límite de solicitudes. Intenta en unos segundos.',
    };
  }
  return {
    status: 500,
    message: msg || 'Error al generar contenido con IA.',
  };
}

function parseDataUrl(dataUrl: string): { mime_type: string; data: string } | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  return {
    mime_type: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
    data: match[2],
  };
}

// 1. Analyze 1-3 uploaded reference images into a reusable code-rendered ThemeSkill (100% free tier)
app.post('/api/studio/analyze-style', async (req: Request, res: Response) => {
  try {
    const niche = String(req.body?.niche || '¿Qué harías si nacieras como alguien famoso?')
      .trim()
      .slice(0, 200);
    const rawImages: string[] = Array.isArray(req.body?.images)
      ? req.body.images.slice(0, 3)
      : [];

    const validImages = rawImages
      .filter((img) => typeof img === 'string')
      .map((img) => parseDataUrl(img))
      .filter((img): img is { mime_type: string; data: string } => img !== null);

    if (validImages.length === 0) {
      res.status(400).json({ error: 'Sube al menos 1 imagen de referencia válida (PNG, JPG o WebP).' });
      return;
    }

    const inputBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; data: string; mime_type: string }
    > = [
      {
        type: 'text',
        text: `Analiza estas ${validImages.length} imagen(es) de referencia y tradúcelas a una paleta y atmósfera para el diseño ÚNICO "Cine Perfil" (siluetas sombreadas de perfil sin ojos anime, figura fantasma luminosa y desenfoque de cine).
Nicho / tema objetivo: "${niche}"

IMPORTANTE:
- Mantén SIEMPRE style: "cine_perfil" y characterStyle: "cine_perfil" (no cambies a otros diseños de personaje).
- Extrae colores hexadecimales reales (#RRGGBB) con excelente contraste inspirados en las referencias.
- Elige la atmósfera ("melancolico", "hollywood", "ciencia", "tension", "amanecer") y el color del fantasma ("violeta", "dorado", "cian") que mejor encajen con las capturas.`,
      },
      ...validImages.map((img) => ({
        type: 'image' as const,
        data: img.data,
        mime_type: img.mime_type,
      })),
    ];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputBlocks,
      system_instruction:
        'Eres director de arte del formato único Cine Perfil para YouTube Shorts. Traduces referencias visuales a atmósfera, luz, fantasma y paletas hexadecimales precisas.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Nombre corto de la receta visual (ej. Hollywood Dorado)' },
            niche: { type: 'string' },
            description: { type: 'string', description: 'Resumen en 1-2 líneas del ambiente detectado' },
            style: { type: 'string', enum: ['cine_perfil'] },
            characterStyle: { type: 'string', enum: ['cine_perfil'] },
            atmosphere: { type: 'string', enum: ATMOSPHERE_ENUM },
            ghostColor: { type: 'string', enum: GHOST_COLOR_ENUM },
            tone: { type: 'string', enum: TONE_ENUM },
            outfit: { type: 'string', enum: OUTFIT_ENUM },
            defaultBackdrop: { type: 'string', enum: BACKDROP_ENUM },
            nameA: { type: 'string' },
            nameB: { type: 'string' },
            colorA: { type: 'string' },
            colorB: { type: 'string' },
            skinColorA: { type: 'string' },
            skinColorB: { type: 'string' },
            hairColorA: { type: 'string' },
            hairColorB: { type: 'string' },
            eyeColorA: { type: 'string' },
            eyeColorB: { type: 'string' },
            paletteBackground: { type: 'string' },
            paletteSecondary: { type: 'string' },
            narrativeFormula: { type: 'array', items: { type: 'string' } },
            toneGuide: { type: 'string' },
          },
          required: [
            'name',
            'niche',
            'description',
            'style',
            'characterStyle',
            'atmosphere',
            'ghostColor',
            'tone',
            'outfit',
            'defaultBackdrop',
            'nameA',
            'nameB',
            'colorA',
            'colorB',
            'skinColorA',
            'skinColorB',
            'hairColorA',
            'hairColorB',
            'eyeColorA',
            'eyeColorB',
            'paletteBackground',
            'paletteSecondary',
            'narrativeFormula',
            'toneGuide',
          ],
        },
      },
    });

    const data = extractJson<any>(interaction.output_text, null);
    if (!data || !data.name) {
      res.status(502).json({ error: 'No se pudo analizar el estilo de las imágenes. Intenta con otra captura.' });
      return;
    }

    res.json({
      skill: {
        ...data,
        style: 'cine_perfil',
        characterStyle: 'cine_perfil',
        eyeStyle: 'ninguno',
        outlineWeight: 'ninguno',
        bodyProportion: 'estilizado',
      },
    });
  } catch (err) {
    console.error('Style analysis error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 2. Search the live web with Google Search grounding & generate 4 ideas with FULL ~40s ElevenLabs scripts
app.post('/api/studio/ideas', async (req: Request, res: Response) => {
  try {
    const topic = String(req.body?.topic || '').trim().slice(0, 260);
    const visualDirection = String(req.body?.visualDirection || '').trim().slice(0, 320);
    const requestedTone = String(req.body?.tone || 'viral_curioso').trim();
    const useWebSearch = req.body?.useWebSearch !== false;
    const searchMode = req.body?.searchMode === 'tema' ? 'tema' : 'tendencias';
    const usedTitles: string[] = Array.isArray(req.body?.usedTitles)
      ? req.body.usedTitles.slice(0, 25).map((t: unknown) => String(t).slice(0, 120))
      : [];
    const activeSkillName = req.body?.skillName ? String(req.body.skillName).slice(0, 80) : '';
    const activeSkillNotes = req.body?.skillNotes ? String(req.body.skillNotes).slice(0, 420) : '';

    const activeTone = TONE_ENUM.includes(requestedTone) ? requestedTone : '';
    const toneInstruction = activeTone
      ? TONE_GUIDE[activeTone]
      : 'Varía el tono entre los 4: viral_curioso, gracioso_absurdo, tenso_impactante y epico_fama.';

    let groundedFindings = '';
    let webSources: GroundedSource[] = [];

    // Step A: Live Google Search grounding (separate call so citations stay exact & JSON stays strict)
    if (useWebSearch) {
      const todayLabel = new Date().toISOString().slice(0, 10);
      const searchFocus =
        searchMode === 'tendencias' || !topic
          ? `problemas reales, crisis, rechazos, ansiedad, críticas, pérdidas o dificultades documentadas que enfrentaron celebridades, futbolistas, cantantes, actores o deportistas famosos y cómo las superaron (${todayLabel}).`
          : `problemas reales, momentos difíciles, crisis, rechazos o luchas personales documentadas relacionadas con "${topic}" y cómo lo afrontó o superó.`;

      const searchPrompt = `Busca en internet en tiempo real y recopila 6 historias o hechos REALES y verificables sobre problemas que enfrentaron famosos ideales para YouTube Shorts de psicología y enseñanza en español.
Enfoque: ${searchFocus}
${usedTitles.length > 0 ? `Evita repetir estos temas ya usados: ${usedTitles.join(' | ')}` : ''}
Para cada hallazgo resume con precisión:
- Qué problema real enfrentó la persona famosa (nombres, etapa, hecho o cifra real).
- Cómo reaccionó o qué decisión tomó para seguir adelante.
- Qué ángulo psicológico y qué enseñanza práctica deja para quien mira el video.
Incluye solo hechos reales respaldados por la búsqueda.`;

      try {
        const searchInteraction = await ai.interactions.create({
          model: 'gemini-helium',
          input: searchPrompt,
          system_instruction:
            'Eres investigador de historias reales de superación y psicología de celebridades para Shorts en español. Reporta solo hechos reales encontrados en la web, sin inventar cifras ni entrevistas.',
          tools: [{ type: 'google_search' }],
          store: false,
        });
        groundedFindings = (searchInteraction.output_text || '').trim();
        webSources = extractGroundedSources(searchInteraction);
      } catch (searchErr) {
        console.warn('Web search fallback (non-fatal):', searchErr);
      }
    }

    const sourcesCatalog = webSources
      .map((src, i) => `[${i}] ${src.title} — ${src.url}`)
      .join('\n');

    const targetDuration = Math.max(40, Math.min(60, Number(req.body?.targetDuration) || 50));
    // Calibrated to the 4 reference 1M+ view Shorts (~2.95 words/sec exact)
    const minWords = Math.round(targetDuration * 2.85);
    const maxWords = Math.round(targetDuration * 3.05);

    // Step B: Convert grounded facts into 4 ideas with 40–60s emotional storytelling scripts
    const writerPrompt = `Crea EXACTAMENTE 4 ideas virales para YouTube Shorts en español contando historias humanas de famosos con las que **cualquiera se identifique de inmediato**.

${topic ? `Tema o famoso pedido por el usuario: "${topic}"` : 'Modo: Historias reales y humanas de famosos distintos (deporte, música, cine, tecnología).'}
${toneInstruction}
${visualDirection ? `Dirección visual pedida: "${visualDirection}"` : ''}
${usedTitles.length > 0 ? `NO repitas ni recicles estos títulos ya usados: ${usedTitles.join(' | ')}` : ''}
${activeSkillName ? `Receta visual activa: "${activeSkillName}". Notas: ${activeSkillNotes}` : ''}

${
  groundedFindings
    ? `HALLAZGOS REALES DE INTERNET (úsalos como base factual; NO inventes noticias ni fuentes):\n${groundedFindings.slice(0, 4800)}\n\nFUENTES DISPONIBLES (asigna sus índices reales en "sourceIndices"):\n${sourcesCatalog || 'Ninguna fuente listada'}`
    : 'No hubo resultados web externos en este intento; propone 4 historias reales y conocidas de celebridades (futbolistas, cantantes, actores o deportistas) y deja sourceIndices vacío.'
}

FÓRMULA VIRAL OBLIGATORIA PARA "script" (listo para ElevenLabs, calibrada a videos de +1M vistas):
- **PROHIBIDO hablar como profesor o psicólogo**: NUNCA digas "en psicología esto se llama", "psicólogos explican", "sesgo cognitivo", "sublimación" ni definiciones raras. Explica todo con **palabras de la calle, fáciles y humanas**, para que cualquiera diga "ese soy yo".
- **Ritmo exacto medido**: **2.95 palabras por segundo** con frases cortas de **10 a 13 palabras** cada una (~3.5 a 4.4 s por plano) para que el video no se detenga nunca.
- **Estructura exacta en 4 tiempos** (sin escribir etiquetas):
  1. **HOOK brutal (~3 a 4 s, 10–12 palabras)**: lo más importante de todo el video.
  2. **DESARROLLO emocional (el cuerpo más largo, en frases de 10–13 palabras)**: montaña rusa real de emociones —tristeza, rabia, soledad, esperanza, alegría, orgullo— para entretener y emocionar.
  3. **MORALEJA cortísima (~4 segundos, 10–12 palabras)**: una sola frase directa y pegajosa al final.
  4. **CTA rapidísimo (~2 segundos, 4–7 palabras)**: NO pidas "comenta", "sígueme" ni "dale like". Cierra con una pregunta íntima y natural con la que cualquiera se identifique (ej. *"¿Alguna vez te sentiste igual?"* o *"¿Tú también lo haces en silencio?"*).
- Duración objetivo: **${targetDuration} segundos** (nunca menos de 40 s y nunca más de 60 s exactos).
- Largo exacto del guion: **entre ${minWords} y ${maxWords} palabras corridas** en español natural.
- **CERO pausas largas, CERO corchetes, CERO acotaciones, CERO emojis, CERO títulos internos.**
- El estilo visual SIEMPRE es style: "cine_perfil" y characterStyle: "cine_perfil".
- **ROPA REAL ("outfit") acorde al famoso**:
  - "futbol" si es futbolista o deportista en cancha.
  - "gala" si es cantante, actor o estrella de premios/alfombra roja.
  - "ejecutivo" si es empresario, fundador o figura de negocios.
  - "casual" (hoodie urbano) si es creador, rapero o historia cotidiana.
  - "novela" (abrigo largo) si es un relato dramático o clásico.
- **ESCENARIO REAL ("backdrop") acorde al famoso**: usa escenarios reales y atmosféricos como "estadio", "cancha_noche", "escenario", "podio", "alfombra_roja", "calle", "penthouse", "ventana_lluvia", "puerta_luz", "espejo_noche", "celda", "escritorio_noche", "vestuario" o "mochila_peso".
- Elige atmósfera ("melancolico", "hollywood", "ciencia", "tension", "amanecer") y ghostColor ("violeta", "dorado", "cian") que contrasten bien.
- En "sourceIndices", devuelve únicamente índices válidos de la lista de fuentes disponibles que respaldan esa idea.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: writerPrompt,
      system_instruction:
        'Eres guionista viral de YouTube Shorts en español. Cuentas historias reales de famosos a 2.95 palabras/seg con frases de 10 a 13 palabras, cero jerga técnica, mucha emoción, hook brutal, moraleja de 4 s y CTA de 2 s.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ideas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  hook: { type: 'string' },
                  concept: { type: 'string' },
                  script: {
                    type: 'string',
                    description: 'Guion completo de 115 a 130 palabras corridas, listo para ElevenLabs, sin corchetes ni pausas largas.',
                  },
                  tone: { type: 'string', enum: TONE_ENUM },
                  sourceIndices: {
                    type: 'array',
                    items: { type: 'number' },
                  },
                  style: { type: 'string', enum: ['cine_perfil'] },
                  characterStyle: { type: 'string', enum: ['cine_perfil'] },
                  atmosphere: { type: 'string', enum: ATMOSPHERE_ENUM },
                  ghostColor: { type: 'string', enum: GHOST_COLOR_ENUM },
                  pillar: { type: 'string', enum: PILLAR_ENUM },
                  outfit: { type: 'string', enum: OUTFIT_ENUM },
                  backdrop: { type: 'string', enum: BACKDROP_ENUM },
                  skillName: { type: 'string' },
                },
                required: [
                  'title',
                  'hook',
                  'concept',
                  'script',
                  'tone',
                  'sourceIndices',
                  'style',
                  'characterStyle',
                  'atmosphere',
                  'ghostColor',
                  'pillar',
                  'outfit',
                  'backdrop',
                  'skillName',
                ],
              },
            },
          },
          required: ['ideas'],
        },
      },
    });

    const data = extractJson<{ ideas: any[] }>(interaction.output_text, { ideas: [] });
    const rawIdeas = Array.isArray(data.ideas) ? data.ideas.slice(0, 4) : [];

    const mappedIdeas = rawIdeas.map((idea) => {
      const indices: number[] = Array.isArray(idea.sourceIndices)
        ? idea.sourceIndices.filter((n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < webSources.length)
        : [];
      const uniqueIndices = Array.from(new Set(indices)).slice(0, 3);
      const matchedSources =
        uniqueIndices.length > 0
          ? uniqueIndices.map((idx) => webSources[idx])
          : [];
      const cleanScript = String(idea.script || '').replace(/\s+/g, ' ').trim();
      return {
        title: String(idea.title || 'Idea viral'),
        hook: String(idea.hook || ''),
        concept: String(idea.concept || ''),
        script: cleanScript,
        wordCount: countWords(cleanScript),
        tone: TONE_ENUM.includes(idea.tone) ? idea.tone : activeTone || 'viral_curioso',
        sources: matchedSources,
        style: 'cine_perfil',
        characterStyle: 'cine_perfil',
        atmosphere: ATMOSPHERE_ENUM.includes(idea.atmosphere) ? idea.atmosphere : 'hollywood',
        ghostColor: GHOST_COLOR_ENUM.includes(idea.ghostColor) ? idea.ghostColor : 'dorado',
        pillar: PILLAR_ENUM.includes(idea.pillar) ? idea.pillar : 'habitos_famosos',
        outfit: OUTFIT_ENUM.includes(idea.outfit) ? idea.outfit : 'casual',
        backdrop: BACKDROP_ENUM.includes(idea.backdrop) ? idea.backdrop : 'alfombra_roja',
        skillName: String(idea.skillName || 'Cine Perfil'),
      };
    });

    res.json({
      ideas: mappedIdeas,
      webGrounded: webSources.length > 0,
      totalSources: webSources.length,
    });
  } catch (err) {
    console.error('Ideas generation error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 3. Build a complete ~40s Cine Perfil Short (8–10 dynamic scenes, retention zooms & exact script split)
app.post('/api/studio/generate-episode', async (req: Request, res: Response) => {
  try {
    const ideaTitle = String(req.body?.title || '').trim().slice(0, 180);
    const ideaHook = String(req.body?.hook || '').trim().slice(0, 220);
    const ideaConcept = String(req.body?.concept || '').trim().slice(0, 480);
    const providedScript = String(req.body?.script || '').trim().slice(0, 2400);
    const requestedTone = String(req.body?.tone || 'viral_curioso').trim();
    const visualDirection = String(req.body?.visualDirection || '').trim().slice(0, 360);
    const requestedAtmosphere = String(req.body?.atmosphere || '').trim();
    const requestedGhostColor = String(req.body?.ghostColor || '').trim();
    const requestedOutfit = String(req.body?.outfit || 'casual');
    const requestedBackdrop = String(req.body?.backdrop || 'alfombra_roja');
    const targetDuration = Math.max(40, Math.min(60, Number(req.body?.targetDuration) || 50));
    const existingSkill = req.body?.existingSkill || null;

    if (!ideaTitle) {
      res.status(400).json({ error: 'Falta el título o idea del Short.' });
      return;
    }

    const activeTone = TONE_ENUM.includes(requestedTone) ? requestedTone : 'epico_fama';
    // Match exact 1M+ view pacing: 10–13 words (~3.8–4.4 s) per visual fragment
    const desiredScenes = targetDuration <= 44 ? 10 : targetDuration <= 53 ? 12 : 14;

    const minEpWords = Math.round(targetDuration * 2.85);
    const maxEpWords = Math.round(targetDuration * 3.05);

    const scriptInstruction = providedScript
      ? `GUION APROBADO (DIVÍDELO LITERALMENTE EN ${desiredScenes} FRAGMENTOS DE ~10 A 13 PALABRAS CADA UNO):
"""
${providedScript}
"""
Regla crítica de ritmo (calibrada a videos de +1M vistas):
- Escena 1 = HOOK brutal (~3–4 s, 10–12 palabras).
- Escenas intermedias = DESARROLLO emocional (10–13 palabras por escena, ~3.5–4.4 s cada una, cambiando plano/emoción rápido).
- Penúltima escena = MORALEJA corta (~4 s exactos, 10–12 palabras).
- Última escena = pregunta final cortísima (~2 s exactos, 4–7 palabras) que identifique al espectador, sin pedir likes, suscripciones ni comentarios.
- Conserva casi todo el guion completo para que dure exactamente ~${targetDuration} s fluidos.`
      : `NO se envió guion previo: escribe una narración corrida de ${minEpWords} a ${maxEpWords} palabras totales (~${targetDuration} s exactos a 2.95 palabras/seg).
- Escena 1 = HOOK brutal (~3–4 s, 10–12 palabras).
- Escenas intermedias = DESARROLLO emocional en fragmentos de 10–13 palabras (lenguaje simple y humano, NUNCA digas "en psicología esto es...").
- Penúltima escena = MORALEJA corta (~4 s, 10–12 palabras).
- Última escena = pregunta final cortísima (~2 s, 4–7 palabras) que identifique al espectador, sin pedir likes, suscripciones ni comentarios.`;

    const prompt = `Monta un YouTube Short completo en diseño único "Cine Perfil" de aproximadamente ${targetDuration} segundos con EXACTAMENTE ${desiredScenes} planos rápidos (10–13 palabras por escena).

Título: "${ideaTitle}"
Gancho: "${ideaHook}"
Concepto: "${ideaConcept}"
${TONE_GUIDE[activeTone]}
${visualDirection ? `Dirección visual pedida: "${visualDirection}".` : ''}
${requestedAtmosphere ? `Atmósfera sugerida: "${requestedAtmosphere}"` : 'Elige la mejor atmósfera entre: melancolico, hollywood, ciencia, tension, amanecer.'}
${requestedGhostColor ? `Color de fantasma sugerido: "${requestedGhostColor}"` : 'Elige ghostColor entre: violeta, dorado, cian.'}
Vestuario sugerido: "${requestedOutfit}"
Escenario inicial sugerido: "${requestedBackdrop}"
${existingSkill ? `Reutiliza esta receta visual: ${JSON.stringify(existingSkill)}` : 'Crea también la receta visual en style: "cine_perfil" con colores hex contrastados.'}

${scriptInstruction}

Reglas visuales, vestuario, tarjetas animadas y retención:
- Mantén SIEMPRE style: "cine_perfil" y characterStyle: "cine_perfil".
- Elige la ROPA ("outfit") real acorde al protagonista: "futbol" (con su dorsal real en "jerseyNumberA", ej. "7" Cristiano, "10" Messi, "23" Jordan), "gala" para cantantes/actores, "ejecutivo" para fundadores/figuras públicas, "casual" (hoodie) para creadores/urbano o "novela" (abrigo largo) para historias dramáticas.
- **COHERENCIA LITERAL GUION ↔ IMAGEN (REGLA CRÍTICA)**:
  - Antes de elegir cada escena pregúntate: *"Si alguien apaga el volumen, ¿entiende exactamente qué ocurre en esa frase?"*
  - **Prohibido repetir el mismo backdrop en dos escenas seguidas** (tampoco entre la moraleja y el CTA).
  - Mapa literal obligatorio:
    - Estadio / afición / partido / gol → "estadio"
    - Infancia / barrio / origen humilde / entrenar de noche → "cancha_noche"
    - Viajar / irse / caminar con rabia / maletas / ciudad → "calle" o "mochila_peso"
    - Fama / cámaras / abucheos / críticas / portadas → "alfombra_roja" o "rueda_prensa"
    - Concierto / cantar / miles de luces → "escenario"
    - Premio / récord / victoria / celebrar → "podio"
    - Desvelo / hotel / celular / 3 AM / techo oscuro → "cama_telefono"
    - Duda sobre sí mismo / miedo a fallar / mirarse al espejo → "espejo_noche"
    - Soltar pantallas / cenar / amigos / calma real → "mesa_cena"
    - Punto de quiebre / levantarse / nuevo inicio / despedida → "puerta_luz"
    - Reflexión / moraleja silenciosa → "ventana_lluvia"
    - Trabajar / escribir / planear de noche → "escritorio_noche"
  - Asigna **un prop literal** acorde al sustantivo o metáfora de la frase: "maletin" (maletas/viaje/distancia), "reloj" (tiempo/prisa/tarde/carrera), "fuego" (rabia/pasión/ganas/no rendirse), "trofeo" (SOLO en la escena cumbre de premio o podio, nunca repetido en escenas previas/posteriores), "corona" (leyenda/rey), "dinero" o "contrato" (riqueza/millones/precio), "telefono" (llamada/redes/pantalla), "corazon_roto" (burlas/abucheos/rechazo/herida), "microfono" (gritos/cantar/aplausos), "llave" (oportunidad/cambio/libertad), "estrella" (sueño/futuro), "balon" (fútbol/gol) o "ninguno".
  - Alinea **poseA** y **emotionA** a la acción exacta: "caminar" si avanza o se va, "celebrar" si triunfa, "pensar" si recuerda, duda o en la pregunta final.
  - Consistencia total de utilería: jamás repitas el mismo objeto físico (trofeo, balón o micrófono) ni muestres dos copias simultáneas en una misma escena.
- **REGLA DE ORO VISUAL (CERO SATURACIÓN DE TARJETITAS)**:
  - Deja **75% a 85% de las escenas completamente LIMPIAS** (bubble: ""), contando la historia con luz, sombras, objetos del guion, reflejos y escenarios cinematográficos.
  - Usa **máximo 1 a 2** recursos en bubble en TODO el video (NUNCA en dos escenas seguidas) y solo cuando aporten un golpe real:
    - **"STAT:0->5|Balones de Oro"**: contador animado con barra para un dato real clave.
    - **"BAT:24->4"** o **"BAT:18->88"**: medidor de energía si el guion habla de agotamiento o recuperación.
    - **"!~PEREZA"** o **"TAG:FRACASO"**: solo para un giro fuerte.
    - **"Q:..."**, **"^A|B|C"**, **"~A|~B|~C"**: úsalos muy rara vez.
  - Si usas "rueda_prensa" (pantalla de chat/redes), puedes escribir mensajes cortos separados por "|" en bubble (ej. "Su viaje nuevo|Su carro nuevo|¿Y yo?") para mostrar literalmente lo que ve en el teléfono.
- Alterna SIEMPRE la cámara para retención máxima: "zoom-in", "zoom-out", "punch-zoom", "impacto", "paneo-izq", "paneo-der", "enfoqueA", "enfoqueB" (nunca repitas la misma en 2 escenas seguidas).
- "headline": máximo 6 palabras con *asteriscos* en la palabra clave.
- "subline": apoyo breve (máximo 5 palabras).
- Incluye paquete SEO para YouTube Shorts.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'Eres director de Shorts de psicología de celebridades en estilo Cine Perfil evolucionado. Asignas vestuario real y escenarios auténticos (estadio nocturno, cancha de barrio, escenario de concierto, podio con trofeo, calle al atardecer) con zooms y cortes de alta retención.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            skill: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                niche: { type: 'string' },
                description: { type: 'string' },
                style: { type: 'string', enum: ['cine_perfil'] },
                characterStyle: { type: 'string', enum: ['cine_perfil'] },
                eyeStyle: { type: 'string', enum: ['ninguno'] },
                outlineWeight: { type: 'string', enum: ['ninguno'] },
                bodyProportion: { type: 'string', enum: ['estilizado'] },
                lightingMood: { type: 'string', enum: LIGHTING_ENUM },
                atmosphere: { type: 'string', enum: ATMOSPHERE_ENUM },
                ghostColor: { type: 'string', enum: GHOST_COLOR_ENUM },
                tone: { type: 'string', enum: TONE_ENUM },
                outfit: { type: 'string', enum: OUTFIT_ENUM },
                defaultBackdrop: { type: 'string', enum: BACKDROP_ENUM },
                nameA: { type: 'string' },
                nameB: { type: 'string' },
                colorA: { type: 'string' },
                colorB: { type: 'string' },
                skinColorA: { type: 'string' },
                skinColorB: { type: 'string' },
                hairColorA: { type: 'string' },
                hairColorB: { type: 'string' },
                eyeColorA: { type: 'string' },
                eyeColorB: { type: 'string' },
                jerseyNumberA: { type: 'string' },
                paletteBackground: { type: 'string' },
                paletteSecondary: { type: 'string' },
                narrativeFormula: { type: 'array', items: { type: 'string' } },
                toneGuide: { type: 'string' },
              },
              required: [
                'name',
                'niche',
                'description',
                'style',
                'characterStyle',
                'eyeStyle',
                'outlineWeight',
                'bodyProportion',
                'lightingMood',
                'atmosphere',
                'ghostColor',
                'outfit',
                'defaultBackdrop',
                'nameA',
                'nameB',
                'colorA',
                'colorB',
                'hairColorA',
                'hairColorB',
                'eyeColorA',
                'eyeColorB',
                'paletteBackground',
                'paletteSecondary',
                'narrativeFormula',
                'toneGuide',
              ],
            },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  duration: { type: 'number' },
                  headline: { type: 'string' },
                  subline: { type: 'string' },
                  narration: { type: 'string' },
                  bubble: { type: 'string' },
                  speaker: { type: 'string', enum: ['narrador', 'A', 'B'] },
                  emotionA: {
                    type: 'string',
                    enum: ['neutral', 'feliz', 'sorprendido', 'enojado', 'triste', 'pensando'],
                  },
                  emotionB: {
                    type: 'string',
                    enum: ['neutral', 'feliz', 'sorprendido', 'enojado', 'triste', 'pensando'],
                  },
                  poseA: { type: 'string', enum: POSE_ENUM },
                  poseB: { type: 'string', enum: POSE_ENUM },
                  prop: { type: 'string', enum: PROP_ENUM },
                  camera: { type: 'string', enum: CAMERA_ENUM },
                  transition: { type: 'string', enum: TRANSITION_ENUM },
                  backdrop: { type: 'string', enum: BACKDROP_ENUM },
                },
                required: [
                  'duration',
                  'headline',
                  'subline',
                  'narration',
                  'bubble',
                  'speaker',
                  'emotionA',
                  'emotionB',
                  'poseA',
                  'poseB',
                  'prop',
                  'camera',
                  'transition',
                  'backdrop',
                ],
              },
            },
            youtube: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                tags: { type: 'array', items: { type: 'string' } },
                pinnedComment: { type: 'string' },
              },
              required: ['title', 'description', 'tags', 'pinnedComment'],
            },
          },
          required: ['skill', 'scenes', 'youtube'],
        },
      },
    });

    const data = extractJson<any>(interaction.output_text, null);
    if (!data || !Array.isArray(data.scenes) || !data.skill) {
      res.status(502).json({ error: 'No se pudo estructurar el episodio generado. Intenta otra vez.' });
      return;
    }

    data.scenes = normalizeSceneDurations(data.scenes, targetDuration);
    res.json(data);
  } catch (err) {
    console.error('Episode generation error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 4. Transcribe uploaded MP3/WAV/M4A with gemini-3.5-transcribe & auto-sync 8–12 Cine Perfil scenes
app.post('/api/studio/sync-audio', async (req: Request, res: Response) => {
  try {
    const audioBase64 = String(req.body?.audioBase64 || '').trim();
    const rawMime = String(req.body?.mimeType || 'audio/mp3').trim().toLowerCase();
    const durationSec = Number(req.body?.durationSec) || 0;
    const visualDirection = String(req.body?.visualDirection || '').trim().slice(0, 360);
    const topicHint = String(req.body?.topicHint || '').trim().slice(0, 180);
    const requestedAtmosphere = String(req.body?.atmosphere || '').trim();
    const requestedGhostColor = String(req.body?.ghostColor || '').trim();

    if (!audioBase64 || durationSec <= 0.5) {
      res.status(400).json({ error: 'Sube un audio MP3, WAV o M4A válido antes de sincronizar.' });
      return;
    }

    const allowedMime =
      rawMime.includes('wav')
        ? 'audio/wav'
        : rawMime.includes('m4a') || rawMime.includes('mp4')
        ? 'audio/m4a'
        : rawMime.includes('webm')
        ? 'audio/webm'
        : 'audio/mp3';

    // Step A: Transcribe exact voiceover with gemini-3.5-transcribe (v1beta audioAi client)
    const tx = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: allowedMime,
        },
        {
          type: 'text',
          text: 'Transcribe exactamente en español todo lo que dice esta voz en off, con buena puntuación y sin añadir comentarios extra.',
        },
      ],
      store: false,
    });

    const transcript = (tx.output_text || '').trim();
    if (!transcript || transcript.length < 6) {
      res.status(422).json({
        error: 'No detectamos voz clara en el audio. Verifica que el MP3 tenga narración.',
      });
      return;
    }

    // Step B: Direct 8–12 Cine Perfil scenes matching the exact transcript & duration
    const desiredScenes = durationSec <= 25 ? 6 : durationSec <= 40 ? 8 : durationSec <= 58 ? 10 : 12;

    const planPrompt = `Eres director cinematográfico del formato "Cine Perfil" para YouTube Shorts.
Recibiste la TRANSCRIPCIÓN EXACTA de un audio de voz en off de ${durationSec.toFixed(2)} segundos:

"""
${transcript}
"""

${topicHint ? `Tema/título de referencia: "${topicHint}"` : ''}
${visualDirection ? `Dirección visual del creador: "${visualDirection}"` : ''}
${requestedAtmosphere ? `Atmósfera preferida: "${requestedAtmosphere}"` : 'Elige la atmósfera más coherente entre: melancolico, hollywood, ciencia, tension, amanecer.'}
${requestedGhostColor ? `Color de fantasma preferido: "${requestedGhostColor}"` : 'Elige ghostColor entre: violeta, dorado, cian.'}

Divide TODA la transcripción en aproximadamente ${desiredScenes} escenas consecutivas SIN omitir ni inventar palabras del audio:
- El campo "narration" de cada escena debe contener el fragmento LITERAL exacto que se escucha en ese tramo (en orden, cubriendo de principio a fin).
- Estima "duration" proporcional a la cantidad de palabras de cada fragmento para que la suma sea cercana a ${durationSec.toFixed(2)} s (el servidor ajustará el redondeo final al milímetro).
- **Coherencia literal**: cada "backdrop" y cada "prop" ("balon", "trofeo", "dinero", "contrato", "corona", "reloj", "telefono", "microfono", "grafico", "corazon_roto", "llave", "maletin", "estrella", "fuego", "ninguno") debe corresponder literalmente a lo que dice ese fragmento del audio.
- Varía "backdrop" SIN repetir el mismo en dos escenas seguidas: estadio, cancha_noche, escenario, podio, alfombra_roja, calle, penthouse, ventana_lluvia (cierre/reflexión), puerta_luz (giro/despedida/nuevo inicio), espejo_noche (duda/autoexamen), mansion, vestuario, rueda_prensa (chat/redes), mesa_cena (calma/amigos), cama_telefono (noche/desvelo), escritorio_noche, mochila_peso (carga/presión), cafe, celda.
- Alterna SIEMPRE cámaras de alta retención: "zoom-in", "zoom-out", "punch-zoom", "impacto", "paneo-izq", "paneo-der", "enfoqueA", "enfoqueB" (sin repetir la misma en escenas seguidas).
- Deja la mayoría de las escenas sin tarjetitas (bubble: ""); usa máximo 1 o 2 overlays en todo el Short.
- Incluye "headline" (máx. 6 palabras con *palabra* destacada), "subline" (máx. 5 palabras) y un paquete SEO para YouTube Shorts.`;

    const director = await ai.interactions.create({
      model: 'gemini-helium',
      input: planPrompt,
      system_instruction:
        'Sincronizas narraciones reales en español con escenas Cine Perfil 9:16 de alta retención. Nunca omites ni reescribes frases de la transcripción; solo las segmentas en planos visuales precisos.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            atmosphere: { type: 'string', enum: ATMOSPHERE_ENUM },
            ghostColor: { type: 'string', enum: GHOST_COLOR_ENUM },
            nameA: { type: 'string' },
            nameB: { type: 'string' },
            colorA: { type: 'string' },
            colorB: { type: 'string' },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  duration: { type: 'number' },
                  headline: { type: 'string' },
                  subline: { type: 'string' },
                  narration: { type: 'string' },
                  bubble: { type: 'string' },
                  speaker: { type: 'string', enum: ['narrador', 'A', 'B'] },
                  emotionA: {
                    type: 'string',
                    enum: ['neutral', 'feliz', 'sorprendido', 'enojado', 'triste', 'pensando'],
                  },
                  emotionB: {
                    type: 'string',
                    enum: ['neutral', 'feliz', 'sorprendido', 'enojado', 'triste', 'pensando'],
                  },
                  poseA: { type: 'string', enum: POSE_ENUM },
                  poseB: { type: 'string', enum: POSE_ENUM },
                  prop: { type: 'string', enum: PROP_ENUM },
                  camera: { type: 'string', enum: CAMERA_ENUM },
                  transition: { type: 'string', enum: TRANSITION_ENUM },
                  backdrop: { type: 'string', enum: BACKDROP_ENUM },
                },
                required: [
                  'duration',
                  'headline',
                  'subline',
                  'narration',
                  'bubble',
                  'speaker',
                  'emotionA',
                  'emotionB',
                  'poseA',
                  'poseB',
                  'prop',
                  'camera',
                  'transition',
                  'backdrop',
                ],
              },
            },
            youtube: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                tags: { type: 'array', items: { type: 'string' } },
                pinnedComment: { type: 'string' },
              },
              required: ['title', 'description', 'tags', 'pinnedComment'],
            },
          },
          required: ['title', 'atmosphere', 'ghostColor', 'colorA', 'colorB', 'scenes', 'youtube'],
        },
      },
    });

    const data = extractJson<any>(director.output_text, null);
    if (!data || !Array.isArray(data.scenes) || data.scenes.length === 0) {
      res.status(502).json({ error: 'No se pudieron sincronizar las escenas con el audio.' });
      return;
    }

    const syncedScenes = normalizeSceneDurations(data.scenes, durationSec);
    res.json({
      transcript,
      title: data.title || topicHint || 'Short sincronizado',
      atmosphere: data.atmosphere || requestedAtmosphere || 'melancolico',
      ghostColor: data.ghostColor || requestedGhostColor || 'violeta',
      nameA: data.nameA || 'Él',
      nameB: data.nameB || 'Mente',
      colorA: data.colorA || '#7EB5A6',
      colorB: data.colorB || '#D89F80',
      scenes: syncedScenes,
      youtube: data.youtube,
    });
  } catch (err) {
    console.error('Audio sync error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Helper: build clean, literal, non-repeating Cine Perfil scenes from any script (fallback / guarantee)
function splitScriptIntoSceneFragments(script: string, desiredCount: number): string[] {
  const clean = script.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentenceParts = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentenceParts.length >= 6 && sentenceParts.length <= 12) {
    return sentenceParts;
  }

  const words = clean.split(' ').filter(Boolean);
  const count = Math.max(6, Math.min(desiredCount, Math.ceil(words.length / 13)));
  const chunkSize = Math.ceil(words.length / count);
  const out: string[] = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    const frag = words.slice(i, i + chunkSize).join(' ').trim();
    if (frag) out.push(frag);
  }
  return out;
}

function inferBackdropFromText(text: string, fallback: string, prev: string): string {
  const t = text.toLowerCase();
  const pick = (candidate: string) => {
    if (candidate !== prev && BACKDROP_ENUM.includes(candidate)) return candidate;
    const alts = [
      'estadio',
      'cancha_noche',
      'calle',
      'alfombra_roja',
      'escenario',
      'podio',
      'cama_telefono',
      'espejo_noche',
      'puerta_luz',
      'ventana_lluvia',
      'escritorio_noche',
      'mesa_cena',
      'mansion',
      'penthouse',
    ];
    return alts.find((b) => b !== prev) || 'ventana_lluvia';
  };
  if (/(estadio|gol|partido|afici|grada|c[eé]sped)/.test(t)) return pick('estadio');
  if (/(ni[ñn]o|infancia|barrio|entren|madrugada|humilde|12 a)/.test(t)) return pick('cancha_noche');
  if (/(malet|viaj|calle|camin|ciudad|irse|partir)/.test(t)) return pick('calle');
  if (/(abuche|cr[ií]tica|prensa|portada|c[aá]mara|fama|foto|flash)/.test(t)) return pick('alfombra_roja');
  if (/(conciert|cant|escenario|micr[oó]fono|gira|show)/.test(t)) return pick('escenario');
  if (/(trofeo|premio|bal[oó]n de oro|r[eé]cord|campe[oó]n|victoria|ganar)/.test(t)) return pick('podio');
  if (/(noche|3 am|hotel|celular|dormir|desvel|lloraba)/.test(t)) return pick('cama_telefono');
  if (/(espejo|duda|miedo|fallar|insegur|verg[üu]enza)/.test(t)) return pick('espejo_noche');
  if (/(cenar|mesa|amigo|familia|calma|silencio)/.test(t)) return pick('mesa_cena');
  if (/(decisi|levant|empez|nuevo|desped|salir|adelante)/.test(t)) return pick('puerta_luz');
  if (/(escrib|trabaj|oficina|plan|estudi)/.test(t)) return pick('escritorio_noche');
  if (/(lluvia|ventana|vida|recuerd|moraleja|pregunta)/.test(t)) return pick('ventana_lluvia');
  if (/(lujo|mansi|millon|dinero|palacio)/.test(t)) return pick('mansion');
  return pick(fallback || 'ventana_lluvia');
}

function inferPropFromText(text: string, backdrop: string, alreadyUsedTrophy: boolean): { prop: string; usedTrophy: boolean } {
  const t = text.toLowerCase();
  if (backdrop === 'podio' && !alreadyUsedTrophy) return { prop: 'trofeo', usedTrophy: true };
  if (/(fuego|rabia|pasi[oó]n|rendir|ardía)/.test(t)) return { prop: 'fuego', usedTrophy: alreadyUsedTrophy };
  if (/(reloj|tiempo|tarde|prisa|hora|a[ñn]o)/.test(t)) return { prop: 'reloj', usedTrophy: alreadyUsedTrophy };
  if (/(bal[oó]n|gol|f[uú]tbol|cancha)/.test(t)) return { prop: 'balon', usedTrophy: alreadyUsedTrophy };
  if (/(malet|equipaj|viaj)/.test(t)) return { prop: 'maletin', usedTrophy: alreadyUsedTrophy };
  if (/(tel[eé]fon|llamad|celular|pantalla|mensaje)/.test(t) && backdrop !== 'mesa_cena') {
    return { prop: 'telefono', usedTrophy: alreadyUsedTrophy };
  }
  if (/(micr[oó]fono|cant|grit|voz)/.test(t)) return { prop: 'microfono', usedTrophy: alreadyUsedTrophy };
  if (/(burla|rechaz|herid|abuche|sol[oa]|llor)/.test(t)) return { prop: 'corazon_roto', usedTrophy: alreadyUsedTrophy };
  if (/(dinero|millon|pag|sueldo)/.test(t)) return { prop: 'dinero', usedTrophy: alreadyUsedTrophy };
  if (/(contrat|firma)/.test(t)) return { prop: 'contrato', usedTrophy: alreadyUsedTrophy };
  if (/(rey|leyenda|corona)/.test(t)) return { prop: 'corona', usedTrophy: alreadyUsedTrophy };
  if (/(sue[ñn]o|estrella|meta)/.test(t)) return { prop: 'estrella', usedTrophy: alreadyUsedTrophy };
  if (/(oportunidad|llave|puerta)/.test(t)) return { prop: 'llave', usedTrophy: alreadyUsedTrophy };
  return { prop: 'ninguno', usedTrophy: alreadyUsedTrophy };
}

function makeShortHeadline(narration: string): string {
  const words = narration
    .replace(/[.,!?¿¡;:"]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  const picked = words.slice(0, 5);
  if (picked.length >= 2) {
    const keyIdx = Math.min(picked.length - 1, picked.length >= 4 ? 2 : 1);
    picked[keyIdx] = `*${picked[keyIdx]}*`;
  }
  return picked.join(' ') || 'Historia real';
}

function buildAutoScenesFromScript(
  script: string,
  defaultBackdrop: string,
  targetDuration: number
): any[] {
  const frags = splitScriptIntoSceneFragments(script, 9);
  const cameras = ['punch-zoom', 'zoom-out', 'paneo-der', 'zoom-in', 'paneo-izq', 'enfoqueA', 'impacto'];
  let prevBackdrop = '';
  let usedTrophy = false;
  const totalWords = frags.reduce((acc, f) => acc + countWords(f), 0) || 1;

  const raw = frags.map((narration, i) => {
    const isFirst = i === 0;
    const isLast = i === frags.length - 1;
    const isSecondLast = i === frags.length - 2;
    const backdrop = isLast
      ? prevBackdrop === 'ventana_lluvia'
        ? 'puerta_luz'
        : 'ventana_lluvia'
      : inferBackdropFromText(narration, defaultBackdrop, prevBackdrop);
    prevBackdrop = backdrop;

    const propRes = inferPropFromText(narration, backdrop, usedTrophy);
    usedTrophy = propRes.usedTrophy;

    const emotionA = isFirst
      ? 'sorprendido'
      : isLast || isSecondLast
      ? 'pensando'
      : /(llor|sol[oa]|trist|abandon|duele)/.test(narration.toLowerCase())
      ? 'triste'
      : /(rabia|enoj|malet|burl|abuche)/.test(narration.toLowerCase())
      ? 'enojado'
      : /(alegr|sonr|gan|logr|triunf|celebr|orgull)/.test(narration.toLowerCase())
      ? 'feliz'
      : 'pensando';

    const poseA =
      emotionA === 'feliz'
        ? 'celebrar'
        : /(camin|malet|viaj|calle|irse)/.test(narration.toLowerCase())
        ? 'caminar'
        : isLast
        ? 'idle'
        : 'pensar';

    const wCount = Math.max(4, countWords(narration));
    const estDur = Math.max(2.0, (wCount / totalWords) * targetDuration);

    return {
      id: `sc_${Date.now()}_${i}`,
      duration: estDur,
      headline: isLast ? narration.replace(/\?$/, '') + '?' : makeShortHeadline(narration),
      subline: isFirst ? 'Historia real' : isLast ? 'Pregunta final' : isSecondLast ? 'La enseñanza' : '',
      narration,
      bubble: '',
      speaker: 'narrador',
      emotionA,
      emotionB: 'neutral',
      poseA,
      poseB: 'idle',
      prop: isLast ? 'ninguno' : propRes.prop,
      camera: cameras[i % cameras.length],
      transition: isFirst || backdrop === 'alfombra_roja' ? 'flash' : isLast ? 'fundido' : 'corte',
      backdrop,
    };
  });

  return normalizeSceneDurations(raw, targetDuration);
}

// 4. Generate 10 complete calendar days per batch (3 batches = 30-day month, obeying Biblia de Trazo9)
app.post('/api/studio/calendar-batch', async (req: Request, res: Response) => {
  try {
    const startDay = Math.max(1, Math.min(21, Number(req.body?.startDay) || 1));
    const count = Math.max(1, Math.min(10, Number(req.body?.count) || 10));
    const topic = String(req.body?.topic || '').trim().slice(0, 240);
    const requestedTone = String(req.body?.tone || 'epico_fama').trim();
    const requestedAtmosphere = String(req.body?.atmosphere || 'melancolico').trim();
    const requestedGhostColor = String(req.body?.ghostColor || 'dorado').trim();
    const targetDuration = Math.max(42, Math.min(58, Number(req.body?.targetDuration) || 50));
    const usedTitles: string[] = Array.isArray(req.body?.usedTitles)
      ? req.body.usedTitles.slice(0, 60).map((t: unknown) => String(t).slice(0, 120))
      : [];
    const activeTone = TONE_ENUM.includes(requestedTone) ? requestedTone : 'epico_fama';
    const minWords = Math.round(targetDuration * 2.75);
    const maxWords = Math.round(targetDuration * 3.05);

    const batchPrompt = `Crea EXACTAMENTE ${count} días distintos y listos para producir (del día ${startDay} al día ${startDay + count - 1}) para el calendario mensual de YouTube Shorts de Trazo9 en español.

${topic ? `Enfoque / nicho del mes: "${topic}"` : 'Enfoque del mes: historias humanas reales de famosos distintos (futbolistas, cantantes, actores, deportistas, empresarios, creadores) con las que cualquiera se identifique.'}
${TONE_GUIDE[activeTone]}
${usedTitles.length > 0 ? `PROHIBIDO repetir o parecerse a estos títulos ya generados: ${usedTitles.join(' | ')}` : ''}

${BIBLIA_GUION_PROMPT}

${BIBLIA_DESCRIPCIONES_PROMPT}

${BIBLIA_ESCENAS_PROMPT}

REGLAS DE VARIEDAD DEL BLOQUE:
- Cada día debe contar la historia de un protagonista o momento DIFERENTE (no repitas el mismo famoso dentro de este bloque).
- Duración objetivo: ~${targetDuration} s (${minWords} a ${maxWords} palabras corridas en "script").
- Alterna "pillar" entre: "habitos_famosos", "trampas_mente", "mentes_extremas", "dilema_tu".
- Alterna "atmosphere" (melancolico, hollywood, ciencia, tension, amanecer) y "ghostColor" (dorado, violeta, cian), priorizando "${requestedAtmosphere}" y "${requestedGhostColor}" cuando encajen.
- Asigna "nameA" (nombre corto del protagonista, ej. "Leo", "Rihanna", "Kobe") y "jerseyNumberA" si outfit es "futbol".`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: batchPrompt,
      system_instruction: `${BIBLIA_SISTEMA_GUIONISTA} ${BIBLIA_SISTEMA_DIRECTOR}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            days: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  hook: { type: 'string' },
                  concept: { type: 'string' },
                  script: { type: 'string' },
                  pillar: { type: 'string', enum: PILLAR_ENUM },
                  tone: { type: 'string', enum: TONE_ENUM },
                  outfit: { type: 'string', enum: OUTFIT_ENUM },
                  backdrop: { type: 'string', enum: BACKDROP_ENUM },
                  atmosphere: { type: 'string', enum: ATMOSPHERE_ENUM },
                  ghostColor: { type: 'string', enum: GHOST_COLOR_ENUM },
                  nameA: { type: 'string' },
                  colorA: { type: 'string' },
                  colorB: { type: 'string' },
                  jerseyNumberA: { type: 'string' },
                  descriptions: {
                    type: 'object',
                    properties: {
                      short: { type: 'string' },
                      medium: { type: 'string' },
                      long: { type: 'string' },
                      hashtags: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                    },
                    required: ['short', 'medium', 'long', 'hashtags'],
                  },
                },
                required: [
                  'title',
                  'hook',
                  'concept',
                  'script',
                  'pillar',
                  'tone',
                  'outfit',
                  'backdrop',
                  'atmosphere',
                  'ghostColor',
                  'nameA',
                  'colorA',
                  'colorB',
                  'descriptions',
                ],
              },
            },
          },
          required: ['days'],
        },
      },
    });

    const parsed = extractJson<{ days: any[] }>(interaction.output_text, { days: [] });
    const rawDays = Array.isArray(parsed.days) ? parsed.days.slice(0, count) : [];

    if (rawDays.length === 0) {
      res.status(502).json({ error: 'No se pudo generar este bloque de días. Reintenta.' });
      return;
    }

    const mappedDays = rawDays.map((item, idx) => {
      const dayNumber = startDay + idx;
      const cleanScript = String(item.script || '').replace(/\s+/g, ' ').trim();
      const words = countWords(cleanScript);
      const estDuration = Math.max(40, Math.min(60, Math.round((words / 2.95) * 10) / 10 || targetDuration));
      const safeBackdrop = BACKDROP_ENUM.includes(item.backdrop) ? item.backdrop : 'estadio';
      const safeOutfit = OUTFIT_ENUM.includes(item.outfit) ? item.outfit : 'casual';
      const safeAtmo = ATMOSPHERE_ENUM.includes(item.atmosphere) ? item.atmosphere : requestedAtmosphere;
      const safeGhost = GHOST_COLOR_ENUM.includes(item.ghostColor) ? item.ghostColor : requestedGhostColor;
      const safeTone = TONE_ENUM.includes(item.tone) ? item.tone : activeTone;
      const safePillar = PILLAR_ENUM.includes(item.pillar) ? item.pillar : 'habitos_famosos';

      const rawTags: string[] = Array.isArray(item.descriptions?.hashtags)
        ? item.descriptions.hashtags
        : [];
      const cleanTags = rawTags
        .map((h) => String(h).trim())
        .filter(Boolean)
        .map((h) => (h.startsWith('#') ? h : `#${h.replace(/\s+/g, '')}`))
        .slice(0, 5);
      while (cleanTags.length < 4) {
        const defaults = ['#shorts', '#historiasreales', '#motivacion', '#superacion', '#trazo9'];
        const next = defaults.find((d) => !cleanTags.includes(d));
        if (!next) break;
        cleanTags.push(next);
      }

      const scenes = buildAutoScenesFromScript(cleanScript, safeBackdrop, estDuration);

      return {
        day: dayNumber,
        id: `day_${Date.now()}_${dayNumber}_${idx}`,
        title: String(item.title || `Historia del día ${dayNumber}`).trim(),
        hook: String(item.hook || '').trim(),
        concept: String(item.concept || '').trim(),
        script: cleanScript,
        pillar: safePillar,
        tone: safeTone,
        status: 'idea',
        targetDuration: estDuration,
        outfit: safeOutfit,
        backdrop: safeBackdrop,
        atmosphere: safeAtmo,
        ghostColor: safeGhost,
        descriptions: {
          short: String(item.descriptions?.short || '').trim(),
          medium: String(item.descriptions?.medium || '').trim(),
          long: String(item.descriptions?.long || '').trim(),
          hashtags: cleanTags,
        },
        story: {
          style: 'cine_perfil',
          characterStyle: 'cine_perfil',
          eyeStyle: 'ninguno',
          outlineWeight: 'ninguno',
          bodyProportion: 'estilizado',
          lightingMood: safeAtmo === 'amanecer' ? 'calido' : 'nocturno',
          outfit: safeOutfit,
          tone: safeTone,
          nameA: String(item.nameA || 'Él').trim().slice(0, 18),
          nameB: 'Crítica',
          colorA: /^#[0-9a-f]{6}$/i.test(String(item.colorA || '')) ? item.colorA : '#C81E32',
          colorB: /^#[0-9a-f]{6}$/i.test(String(item.colorB || '')) ? item.colorB : '#D89F80',
          skinColorA: '#E4B896',
          skinColorB: '#EAC4A6',
          hairColorA: '#241D22',
          hairColorB: '#3D2A24',
          eyeColorA: '#151821',
          eyeColorB: '#151821',
          jerseyNumberA: item.jerseyNumberA ? String(item.jerseyNumberA).slice(0, 3) : undefined,
          showNameBadges: false,
          atmosphere: safeAtmo,
          ghostColor: safeGhost,
          captionGlow: true,
          cineBlurIntensity: 0.9,
          captionPosition: 'arriba',
          showVignette: true,
          scenes,
        },
        updatedAt: Date.now(),
      };
    });

    res.json({ days: mappedDays });
  } catch (err) {
    console.error('Calendar batch error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Trazo9 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
