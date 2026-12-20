import {
  CalendarDay,
  CineAtmosphereId,
  DayStatus,
  GhostColorId,
  MonthPlan,
  StoryBackdrop,
} from '../types/studio';
import { STORY_TEMPLATES } from './storyTemplates';

export const MONTH_PLAN_STORAGE_KEY = 'trazo9_month_plan_v1';

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MONTH_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

const CRISTIANO_DEC21_MIGRATED_KEY = 'trazo9_cristiano_dec21_v1';
const MESSI_DEC22_MIGRATED_KEY = 'trazo9_messi_dec22_v1';
const MESSI_PACK_V2_MIGRATED_KEY = 'trazo9_messi_pack_v2';

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getShortMonthLabel(month: number): string {
  return MONTH_SHORT_ES[month] || 'Mes';
}

export const DAY_STATUS_META: Record<
  DayStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  idea: {
    label: 'Idea',
    color: '#A1A1AA',
    bg: 'rgba(161, 161, 170, 0.12)',
    border: 'rgba(161, 161, 170, 0.24)',
  },
  audio: {
    label: 'Audio',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.30)',
  },
  listo: {
    label: 'Listo',
    color: '#38BDF8',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.30)',
  },
  publicado: {
    label: 'Publicado',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.30)',
  },
};

export const PILLAR_LABELS: Record<string, string> = {
  habitos_famosos: 'Famosos',
  trampas_mente: 'Mente',
  mentes_extremas: 'Disciplina',
  dilema_tu: 'Dilema',
};

export const ATMOSPHERE_LABELS: Record<CineAtmosphereId, string> = {
  melancolico: 'Melancólico',
  hollywood: 'Hollywood',
  ciencia: 'Frío / Cine',
  tension: 'Tensión',
  amanecer: 'Amanecer',
};

export const GHOST_COLOR_LABELS: Record<GhostColorId, string> = {
  dorado: 'Dorado',
  violeta: 'Violeta',
  cian: 'Cian',
};

export const BACKDROP_PREVIEW: Record<
  StoryBackdrop,
  { label: string; gradient: string; accent: string }
> = {
  estadio: {
    label: 'Estadio',
    gradient: 'linear-gradient(135deg, #0b192c 0%, #17375e 52%, #0a2e22 100%)',
    accent: '#93C5FD',
  },
  cancha_noche: {
    label: 'Cancha nocturna',
    gradient: 'linear-gradient(135deg, #0d1221 0%, #1b2842 55%, #1d2d2a 100%)',
    accent: '#FCD34D',
  },
  calle: {
    label: 'Calle nocturna',
    gradient: 'linear-gradient(135deg, #171522 0%, #2a2235 55%, #3b2a22 100%)',
    accent: '#FDBA74',
  },
  alfombra_roja: {
    label: 'Alfombra roja',
    gradient: 'linear-gradient(135deg, #1a0b12 0%, #4d1323 50%, #23121b 100%)',
    accent: '#FDE68A',
  },
  escenario: {
    label: 'Escenario',
    gradient: 'linear-gradient(135deg, #130b24 0%, #3a1a5e 55%, #0e1726 100%)',
    accent: '#C4B5FD',
  },
  podio: {
    label: 'Podio',
    gradient: 'linear-gradient(135deg, #1f1708 0%, #4a3512 52%, #13110e 100%)',
    accent: '#FACC15',
  },
  ventana_lluvia: {
    label: 'Ventana lluvia',
    gradient: 'linear-gradient(135deg, #0b1520 0%, #1a3044 55%, #0e1924 100%)',
    accent: '#7DD3FC',
  },
  puerta_luz: {
    label: 'Puerta de luz',
    gradient: 'linear-gradient(135deg, #111319 0%, #383126 52%, #6d5529 100%)',
    accent: '#FEF08A',
  },
  espejo_noche: {
    label: 'Espejo noche',
    gradient: 'linear-gradient(135deg, #0d1218 0%, #1f2b36 55%, #11151b 100%)',
    accent: '#A5F3FC',
  },
  mansion: {
    label: 'Mansión',
    gradient: 'linear-gradient(135deg, #181410 0%, #3a2f22 55%, #1a1714 100%)',
    accent: '#E9D5A1',
  },
  penthouse: {
    label: 'Penthouse',
    gradient: 'linear-gradient(135deg, #0b1020 0%, #242647 55%, #1b1528 100%)',
    accent: '#A5B4FC',
  },
  mesa_cena: {
    label: 'Mesa cálida',
    gradient: 'linear-gradient(135deg, #1e130e 0%, #44291b 55%, #17100c 100%)',
    accent: '#FDBA74',
  },
  cama_telefono: {
    label: 'Noche celular',
    gradient: 'linear-gradient(135deg, #0b0e18 0%, #192647 55%, #0a0c14 100%)',
    accent: '#60A5FA',
  },
  escritorio_noche: {
    label: 'Escritorio',
    gradient: 'linear-gradient(135deg, #14120e 0%, #30281d 55%, #0e0e12 100%)',
    accent: '#FDE68A',
  },
  mochila_peso: {
    label: 'Carga diaria',
    gradient: 'linear-gradient(135deg, #12151f 0%, #272d3d 55%, #101218 100%)',
    accent: '#94A3B8',
  },
  rueda_prensa: {
    label: 'Redes / Prensa',
    gradient: 'linear-gradient(135deg, #101420 0%, #222e4a 55%, #131620 100%)',
    accent: '#93C5FD',
  },
  vestuario: {
    label: 'Vestuario',
    gradient: 'linear-gradient(135deg, #12161c 0%, #25303d 55%, #0f1216 100%)',
    accent: '#CBD5E1',
  },
  avion_privado: {
    label: 'Avión privado',
    gradient: 'linear-gradient(135deg, #0e1424 0%, #2a3450 55%, #1a2133 100%)',
    accent: '#E2E8F0',
  },
  balcon: {
    label: 'Balcón',
    gradient: 'linear-gradient(135deg, #111827 0%, #2b354f 55%, #4a3531 100%)',
    accent: '#FCD34D',
  },
  cafe: {
    label: 'Café',
    gradient: 'linear-gradient(135deg, #1d1510 0%, #443123 55%, #1a130e 100%)',
    accent: '#FDBA74',
  },
  sala: {
    label: 'Sala',
    gradient: 'linear-gradient(135deg, #16151c 0%, #2d2b38 55%, #15141a 100%)',
    accent: '#D4D4D8',
  },
  oficina: {
    label: 'Oficina',
    gradient: 'linear-gradient(135deg, #101319 0%, #212a36 55%, #12151a 100%)',
    accent: '#93C5FD',
  },
  cocina: {
    label: 'Cocina',
    gradient: 'linear-gradient(135deg, #191614 0%, #362e26 55%, #171412 100%)',
    accent: '#FDE68A',
  },
  celda: {
    label: 'Encierro',
    gradient: 'linear-gradient(135deg, #0f1114 0%, #262b30 55%, #0c0d10 100%)',
    accent: '#94A3B8',
  },
  messi_consultorio: {
    label: 'Consultorio · 1.40 m',
    gradient: 'linear-gradient(135deg, #0E1722 0%, #192938 55%, #101822 100%)',
    accent: '#38BDF8',
  },
  messi_rosario_noche: {
    label: 'Rosario · Noche',
    gradient: 'linear-gradient(135deg, #090D1A 0%, #13192C 55%, #2B1F19 100%)',
    accent: '#FBBF24',
  },
  messi_porton_river: {
    label: 'Portón cerrado',
    gradient: 'linear-gradient(135deg, #10101F 0%, #311B2D 52%, #7A3B2E 100%)',
    accent: '#F87171',
  },
  messi_cafe_servilleta: {
    label: 'Café · Servilleta',
    gradient: 'linear-gradient(135deg, #1F1410 0%, #3D271C 52%, #714526 100%)',
    accent: '#FDE68A',
  },
  messi_aeropuerto: {
    label: 'Aeropuerto · ROS → BCN',
    gradient: 'linear-gradient(135deg, #0A0F18 0%, #15253A 55%, #1E293B 100%)',
    accent: '#38BDF8',
  },
  messi_camp_nou: {
    label: 'Túnel azulgrana',
    gradient: 'linear-gradient(135deg, #07122B 0%, #1D4ED8 52%, #9F1239 100%)',
    accent: '#93C5FD',
  },
  messi_mundial_podio: {
    label: 'Podio mundial · 0→8',
    gradient: 'linear-gradient(135deg, #0C1730 0%, #1B2E4E 48%, #594418 100%)',
    accent: '#FACC15',
  },
  messi_mural_amanecer: {
    label: 'Mural amanecer',
    gradient: 'linear-gradient(135deg, #1E3A5F 0%, #5DA2D5 52%, #F5B971 100%)',
    accent: '#FDE68A',
  },
};

export function createMonthLabel(year: number, month: number): string {
  return `${MONTH_NAMES_ES[month] || 'Mes'} ${year}`;
}

export function createEmptyAnalytics(): NonNullable<CalendarDay['analytics']> {
  return {
    youtube: {},
    tiktok: {},
    instagram: {},
    verdict: 'prueba',
    notes: '',
  };
}

/**
 * Comprime una captura de pantalla de retención en el navegador (~40-85 KB)
 * para guardarla en localStorage sin saturar el límite de ~5 MB.
 */
export function compressRetentionImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen inválido.'));
      img.onload = () => {
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#09090B';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL('image/webp', 0.74);
        if (webp.startsWith('data:image/webp')) {
          resolve(webp);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.74));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function createSeedCristianoDay(): CalendarDay {
  const tpl = STORY_TEMPLATES.find((t) => t.id === 'cine-perfil-cristiano') || STORY_TEMPLATES[0];
  const story = tpl.storyDefaults!;
  const fullScript = story.scenes
    .map((s) => (s.narration || '').trim())
    .filter(Boolean)
    .join(' ');

  return {
    day: 21,
    id: 'day_seed_cristiano',
    title: 'La herida de Cristiano',
    hook: 'El día que Cristiano casi lo deja todo, no fue por una lesión.',
    concept: 'La soledad de los 12 años en Madeira, la rabia contenida y cómo callar dudas sin rendirse.',
    script: fullScript,
    pillar: 'habitos_famosos',
    tone: 'epico_fama',
    status: 'listo',
    targetDuration: 57.48,
    outfit: 'futbol',
    backdrop: 'estadio',
    atmosphere: 'melancolico',
    ghostColor: 'dorado',
    descriptions: {
      short: 'El día que Cristiano casi deja el fútbol no fue por una lesión. ¿Alguna vez quisiste rendirte en silencio?',
      medium:
        'A los 12 años Cristiano lloraba lejos de su mamá mientras otros se burlaban de él. No ganó por suerte: decidió seguir caminando cuando todo pesaba. ¿Alguna vez quisiste rendirte en silencio?',
      long:
        'Todos ven los cinco Balones de Oro y el estadio gritando su nombre, pero pocos recuerdan al niño de 12 años que llamaba llorando a su casa cada noche. Cuando sientes que haces todo bien y aun así te señalan, es fácil pensar en tirar la toalla. La historia de Cristiano recuerda algo simple: cada lágrima silenciosa construye la fuerza que nadie puede quitarte. ¿Alguna vez quisiste rendirte en silencio?',
      hashtags: ['#cristianoronaldo', '#historiasreales', '#superacion', '#motivacion', '#shorts'],
    },
    story: {
      ...story,
      scenes: story.scenes.map((sc) => ({ ...sc })),
    },
    audioMeta: {
      name: 'Brian · ElevenLabs sin silencios (57.5 s)',
      duration: 57.48,
      trimmedSeconds: 7.57,
      syncedAt: Date.now(),
    },
    analytics: createEmptyAnalytics(),
    updatedAt: Date.now(),
  };
}

function estimateWordTimings(text: string, durationSec: number): [number, number][] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const weights = words.map((w) => {
    const clean = w.replace(/[^\p{L}\p{N}]/gu, '');
    const vowelGroups = clean.match(/[aeiouáéíóúüAEIOUÁÉÍÓÚÜ]+/g);
    const syl = Math.max(1, vowelGroups ? vowelGroups.length : 1);
    const pause = /[.,;:?!]$/.test(w) ? 0.55 : 0;
    return syl + pause;
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  const startPad = 0.08;
  const usable = Math.max(0.5, durationSec - 0.22);
  let cursor = startPad;
  return weights.map((wt) => {
    const span = (wt / totalW) * usable;
    const pair: [number, number] = [
      Math.round(cursor * 100) / 100,
      Math.round((cursor + span) * 100) / 100,
    ];
    cursor += span;
    return pair;
  });
}

export function createSeedMessiDay(): CalendarDay {
  const tpl = STORY_TEMPLATES.find((t) => t.id === 'cine-perfil-messi') || STORY_TEMPLATES[0];
  const story = tpl.storyDefaults!;
  const scenesWithTimings = story.scenes.map((sc) => ({
    ...sc,
    wordTimings: estimateWordTimings(sc.narration || '', sc.duration),
  }));
  const fullScript = scenesWithTimings
    .map((s) => (s.narration || '').trim())
    .filter(Boolean)
    .join(' ');

  return {
    day: 22,
    id: 'day_seed_messi',
    title: 'La servilleta de Messi',
    hook: 'Con once años le dijeron que no iba a crecer casi nada.',
    concept: 'Las inyecciones nocturnas, el rechazo de River, el contrato improvisado en una servilleta y 8 Balones de Oro.',
    script: fullScript,
    pillar: 'habitos_famosos',
    tone: 'epico_fama',
    status: 'audio',
    targetDuration: 55.2,
    outfit: 'futbol',
    scenePackId: 'messi',
    backdrop: 'messi_cafe_servilleta',
    atmosphere: 'melancolico',
    ghostColor: 'cian',
    descriptions: {
      short: 'Nadie quiso pagar su tratamiento, así que lo firmaron en una servilleta. ¿Alguna vez te hicieron sentir demasiado pequeño?',
      medium:
        'A los 11 años Messi se inyectaba las piernas cada noche mientras otros cerraban puertas por el costo médico. Una servilleta en Barcelona cambió la historia del fútbol. ¿Alguna vez te hicieron sentir demasiado pequeño?',
      long:
        'Todos celebran sus ocho Balones de Oro y la copa del mundo, pero pocos recuerdan al niño que a los once años se ponía inyecciones solo cada noche porque su familia ya no podía pagar el tratamiento. River Plate lo vio brillar y aun así no apostó por él. En diciembre del 2000, en una mesa de Barcelona y sin papeles formales, firmaron su destino en una servilleta. No necesitas que todos crean en ti, solo alguien que te vea. ¿Alguna vez te hicieron sentir demasiado pequeño?',
      hashtags: ['#messi', '#lionelmessi', '#historiasreales', '#superacion', '#shorts'],
    },
    story: {
      ...story,
      scenes: scenesWithTimings,
    },
    analytics: createEmptyAnalytics(),
    updatedAt: Date.now(),
  };
}

export function createInitialMonthPlan(): MonthPlan {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  return {
    id: `plan_${year}_${month + 1}`,
    label: createMonthLabel(year, month),
    year,
    month,
    topic: 'Historias humanas reales de famosos con las que cualquiera se identifica',
    tone: 'epico_fama',
    atmosphere: 'melancolico',
    ghostColor: 'dorado',
    createdAt: Date.now(),
    days: [createSeedCristianoDay(), createSeedMessiDay()],
  };
}

export function loadMonthPlan(): MonthPlan {
  try {
    const raw = localStorage.getItem(MONTH_PLAN_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CRISTIANO_DEC21_MIGRATED_KEY, '1');
      localStorage.setItem(MESSI_DEC22_MIGRATED_KEY, '1');
      localStorage.setItem(MESSI_PACK_V2_MIGRATED_KEY, '1');
      return createInitialMonthPlan();
    }
    const parsed = JSON.parse(raw) as MonthPlan;
    if (!parsed || !Array.isArray(parsed.days)) return createInitialMonthPlan();

    let nextDays = parsed.days;
    let changed = false;

    if (!localStorage.getItem(CRISTIANO_DEC21_MIGRATED_KEY)) {
      const hasDay21 = nextDays.some((d) => d.day === 21);
      if (!hasDay21) {
        nextDays = nextDays.map((d) =>
          d.id === 'day_seed_cristiano' && d.day === 1
            ? { ...d, day: 21, updatedAt: Date.now() }
            : d
        );
        changed = true;
      }
      localStorage.setItem(CRISTIANO_DEC21_MIGRATED_KEY, '1');
    }

    if (!localStorage.getItem(MESSI_DEC22_MIGRATED_KEY)) {
      const hasMessi = nextDays.some((d) => d.id === 'day_seed_messi');
      if (!hasMessi) {
        const messi = createSeedMessiDay();
        const usedDays = new Set(nextDays.map((d) => d.day));
        if (usedDays.has(messi.day)) {
          let free = 22;
          while (usedDays.has(free) && free <= 31) free++;
          if (free <= 31) messi.day = free;
        }
        nextDays = [...nextDays, messi];
        changed = true;
      }
      localStorage.setItem(MESSI_DEC22_MIGRATED_KEY, '1');
    }

    if (!localStorage.getItem(MESSI_PACK_V2_MIGRATED_KEY)) {
      const freshMessiTpl = STORY_TEMPLATES.find((t) => t.id === 'cine-perfil-messi')?.storyDefaults;
      if (freshMessiTpl) {
        nextDays = nextDays.map((d) => {
          if (d.id !== 'day_seed_messi') return d;
          const alreadyCustom = d.story?.scenes?.some((sc) =>
            String(sc.backdrop || '').startsWith('messi_')
          );
          if (alreadyCustom) {
            return { ...d, scenePackId: 'messi' };
          }
          const upgradedScenes = d.story.scenes.map((sc, idx) => {
            const tplScene = freshMessiTpl.scenes[idx];
            if (!tplScene) return sc;
            return {
              ...sc,
              backdrop: tplScene.backdrop,
              subline: tplScene.subline,
              prop: tplScene.prop,
              poseA: tplScene.poseA,
            };
          });
          changed = true;
          return {
            ...d,
            scenePackId: 'messi',
            backdrop: 'messi_cafe_servilleta',
            story: {
              ...d.story,
              scenes: upgradedScenes,
            },
            updatedAt: Date.now(),
          };
        });
      }
      localStorage.setItem(MESSI_PACK_V2_MIGRATED_KEY, '1');
    }

    if (changed) {
      const updated: MonthPlan = { ...parsed, days: nextDays };
      saveMonthPlan(updated);
      return updated;
    }

    return parsed;
  } catch {
    return createInitialMonthPlan();
  }
}

export function saveMonthPlan(plan: MonthPlan): void {
  try {
    localStorage.setItem(MONTH_PLAN_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // ignore quota error cleanly
  }
}

export function getLocalStorageUsageKb(): number {
  try {
    let bytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k) || '';
      bytes += (k.length + v.length) * 2;
    }
    return Math.round((bytes / 1024) * 10) / 10;
  } catch {
    return 0;
  }
}

export function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function formatMmSs(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  const tenths = Math.floor((s - Math.floor(s)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}.${tenths}`;
}
