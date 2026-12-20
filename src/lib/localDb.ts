import { CalendarDay, MonthPlan } from '../types/studio';
import { sanitizePublishedUrl } from './urlSafety';

const DB_NAME = 'trazo9_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'plans';
const ACTIVE_PLAN_KEY = 'active_month_plan';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadPlanFromIndexedDb(): Promise<MonthPlan | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_PLAN_KEY);
      req.onsuccess = () => {
        const val = req.result as MonthPlan | undefined;
        resolve(val && Array.isArray(val.days) ? val : null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function savePlanToIndexedDb(plan: MonthPlan): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(plan, ACTIVE_PLAN_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export interface StorageUsageInfo {
  usedMb: number;
  quotaMb: number;
  engine: 'IndexedDB' | 'localStorage';
}

export async function getStorageUsageInfo(plan: MonthPlan): Promise<StorageUsageInfo> {
  const fallbackBytes = JSON.stringify(plan).length * 2;
  try {
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      const used = Math.max(est.usage || 0, fallbackBytes);
      const quota = est.quota || 250 * 1024 * 1024;
      return {
        usedMb: Math.round((used / (1024 * 1024)) * 100) / 100,
        quotaMb: Math.round(quota / (1024 * 1024)),
        engine: typeof indexedDB !== 'undefined' ? 'IndexedDB' : 'localStorage',
      };
    }
  } catch {
    // ignore estimate errors
  }
  return {
    usedMb: Math.round((fallbackBytes / (1024 * 1024)) * 100) / 100,
    quotaMb: 50,
    engine: typeof indexedDB !== 'undefined' ? 'IndexedDB' : 'localStorage',
  };
}

/**
 * Calcula cuántos días seguidos tienes cubiertos a partir de hoy (o del próximo video),
 * para mantener el colchón semanal sin fallar ni un día rumbo a la monetización.
 */
export function computePublishingBuffer(plan: MonthPlan): {
  readyDays: number;
  audioDays: number;
  totalAhead: number;
  streakFromToday: number;
} {
  const now = new Date();
  const isThisMonth = plan.year === now.getFullYear() && plan.month === now.getMonth();
  const today = isThisMonth ? now.getDate() : 1;

  const upcoming = plan.days.filter(
    (d) => d.day >= today && d.status !== 'publicado'
  );
  const readyDays = upcoming.filter((d) => d.status === 'listo').length;
  const audioDays = upcoming.filter((d) => d.status === 'audio').length;

  const coveredDays = new Set(
    plan.days
      .filter((d) => d.status === 'listo' || d.status === 'audio' || d.status === 'publicado')
      .map((d) => d.day)
  );
  let streakFromToday = 0;
  const startDay = coveredDays.has(today) ? today : today + 1;
  for (let d = startDay; d <= 31; d++) {
    if (coveredDays.has(d)) streakFromToday++;
    else break;
  }

  return {
    readyDays,
    audioDays,
    totalAhead: readyDays + audioDays,
    streakFromToday,
  };
}

/**
 * Limpia únicamente videos ya publicados antiguos que NO estén marcados como "repetir".
 * Conserva siempre los próximos 7 días y todos los ganadores.
 */
export function pruneOldPublishedDays(plan: MonthPlan): {
  nextPlan: MonthPlan;
  removedCount: number;
} {
  const now = new Date();
  const isCurrent = plan.year === now.getFullYear() && plan.month === now.getMonth();
  const cutoffDay = isCurrent ? Math.max(1, now.getDate() - 1) : 32;

  const kept: CalendarDay[] = [];
  let removedCount = 0;
  for (const d of plan.days) {
    const isWinner = d.analytics?.verdict === 'repetir';
    const isPublished = d.status === 'publicado';
    const isOld = d.day < cutoffDay;
    if (isPublished && isOld && !isWinner) {
      removedCount++;
      continue;
    }
    kept.push(d);
  }
  return {
    nextPlan: { ...plan, days: kept },
    removedCount,
  };
}

/**
 * Valida y sanitiza un episodio único JSON importado desde otra IA (chat web o repo).
 */
export function parseSingleVideoJson(rawText: string): CalendarDay | null {
  try {
    const parsed = JSON.parse(rawText);
    const candidate = parsed?.dayObj ?? parsed?.video ?? parsed;
    if (!candidate || typeof candidate !== 'object') return null;
    if (!candidate.id || !candidate.title || !candidate.story || !Array.isArray(candidate.story.scenes)) {
      return null;
    }
    const safeDay = Math.max(1, Math.min(31, Math.round(Number(candidate.day) || 23)));
    const safeStatus = ['idea', 'audio', 'listo', 'publicado'].includes(candidate.status)
      ? candidate.status
      : 'idea';

    const analytics = candidate.analytics && typeof candidate.analytics === 'object'
      ? {
          youtube: {
            ...(candidate.analytics.youtube || {}),
            url: sanitizePublishedUrl(candidate.analytics.youtube?.url),
          },
          tiktok: {
            ...(candidate.analytics.tiktok || {}),
            url: sanitizePublishedUrl(candidate.analytics.tiktok?.url),
          },
          instagram: {
            ...(candidate.analytics.instagram || {}),
            url: sanitizePublishedUrl(candidate.analytics.instagram?.url),
          },
          verdict: ['prueba', 'repetir', 'descartar'].includes(candidate.analytics.verdict)
            ? candidate.analytics.verdict
            : 'prueba',
          notes: String(candidate.analytics.notes || ''),
          updatedAt: Number(candidate.analytics.updatedAt) || Date.now(),
        }
      : { youtube: {}, tiktok: {}, instagram: {}, verdict: 'prueba' as const, notes: '' };

    return {
      ...(candidate as CalendarDay),
      id: String(candidate.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || `ep_${Date.now()}`,
      day: safeDay,
      status: safeStatus,
      analytics,
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

/**
 * Genera el informe Markdown (`BITACORA_APRENDIZAJES.md`) con métricas reales,
 * ganchos ganadores, links y lecciones para que las 3 IAs aprendan de tu audiencia.
 */
export function buildLearningsMarkdown(plan: MonthPlan): string {
  const todayStr = new Date().toISOString().slice(0, 10);
  const rows = [...plan.days]
    .map((d) => {
      const yt = d.analytics?.youtube || {};
      const tt = d.analytics?.tiktok || {};
      const ig = d.analytics?.instagram || {};
      const totalViews = (yt.views || 0) + (tt.views || 0) + (ig.views || 0);
      return { d, yt, tt, ig, totalViews };
    })
    .sort((a, b) => b.totalViews - a.totalViews);

  const winners = rows.filter((r) => r.d.analytics?.verdict === 'repetir');
  const tested = rows.filter((r) => r.totalViews > 0);
  const totalAll = rows.reduce((acc, r) => acc + r.totalViews, 0);

  const lines: string[] = [
    `# Bitácora de Aprendizajes Reales — Trazo9`,
    ``,
    `> Actualizado: **${todayStr}** · Mes: **${plan.label}**`,
    `> Guarda este archivo dentro de \`biblia_trazo9/BITACORA_APRENDIZAJES.md\` para que tus 3 IAs aprendan exactamente qué funciona con tu audiencia real.`,
    ``,
    `---`,
    ``,
    `## 1. Resumen real`,
    ``,
    `- **Videos registrados**: ${plan.days.length}`,
    `- **Videos con métricas reales**: ${tested.length}`,
    `- **Vistas totales acumuladas**: ${totalAll.toLocaleString('es-ES')}`,
    `- **Videos marcados como "Repetir formato"**: ${winners.length}`,
    ``,
    `## 2. Ranking real (ordenado por vistas)`,
    ``,
    `| Día | Título | Pack | Estado | Veredicto | Vistas YT | Quedaron % | % Prom YT | Vistas TT | Completo TT % | Vistas IG | Skip IG 3s | Total |`,
    `| :-: | :----- | :--- | :----- | :-------- | --------: | ---------: | --------: | --------: | ------------: | --------: | ---------: | ----: |`,
  ];

  for (const r of rows) {
    const { d, yt, tt, ig, totalViews } = r;
    const verdict = d.analytics?.verdict || 'prueba';
    lines.push(
      `| ${String(d.day).padStart(2, '0')} | ${d.title} | ${d.scenePackId || 'clasico'} | ${d.status} | ${verdict} | ${yt.views ?? 0} | ${yt.stayedToWatchPct ?? '—'} | ${yt.avgPercentViewed ?? '—'} | ${tt.views ?? 0} | ${tt.fullVideoPct ?? '—'} | ${ig.views ?? 0} | ${ig.skipRatePct ?? '—'} | **${totalViews}** |`
    );
  }

  lines.push(``, `## 3. Fórmulas ganadoras y aprendizajes por video`, ``);

  for (const r of rows) {
    const { d, yt, tt, ig } = r;
    const links = [
      yt.url ? `[YouTube](${sanitizePublishedUrl(yt.url)})` : '',
      tt.url ? `[TikTok](${sanitizePublishedUrl(tt.url)})` : '',
      ig.url ? `[Instagram](${sanitizePublishedUrl(ig.url)})` : '',
    ].filter(Boolean);

    lines.push(`### Día ${String(d.day).padStart(2, '0')} — ${d.title} (\`${d.analytics?.verdict || 'prueba'}\`)`);
    lines.push(`- **Hook**: "${d.hook}"`);
    lines.push(`- **Duración**: ${(d.audioMeta?.duration ?? d.targetDuration).toFixed(1)} s · **Escenas**: ${d.story.scenes.length} · **Pack visual**: \`${d.scenePackId || 'clasico'}\``);
    if (links.length > 0) lines.push(`- **Enlaces publicados**: ${links.join(' · ')}`);
    if (d.analytics?.notes?.trim()) {
      lines.push(`- **Aprendizaje / Nota**: ${d.analytics.notes.trim()}`);
    } else {
      lines.push(`- **Aprendizaje / Nota**: _(sin notas todavía)_`);
    }
    lines.push(``);
  }

  lines.push(
    `---`,
    ``,
    `## 4. Instrucción rápida para las otras 2 IAs`,
    ``,
    `- Prioriza los ganchos y estructuras emocionales marcados como \`repetir\`.`,
    `- Evita repetir los packs visuales ya listados en \`biblia_trazo9/RECETARIO_ESCENARIOS.md\`.`,
    `- Crea siempre 1 ficha independiente por video en \`src/data/episodes/\` para que el calendario se sincronice solo.`
  );

  return lines.join('\n');
}
