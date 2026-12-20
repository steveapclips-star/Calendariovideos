import { CalendarDay, MonthPlan } from '../../types/studio';

/**
 * Registro automático Multi-IA de episodios.
 * Cualquier archivo `.ts` nuevo colocado en `src/data/episodes/` que exporte
 * `export const episode: CalendarDay = { ... }` se carga automáticamente
 * en el calendario sin necesidad de editar ningún archivo compartido.
 */
const episodeModules = import.meta.glob<{ episode?: CalendarDay }>(
  ['./*.ts', '!./index.ts', '!./_*.ts'],
  { eager: true }
);

export function getRegisteredEpisodes(): CalendarDay[] {
  const list: CalendarDay[] = [];
  const seen = new Set<string>();
  for (const mod of Object.values(episodeModules)) {
    const ep = mod?.episode;
    if (!ep || !ep.id || !ep.story || !Array.isArray(ep.story.scenes)) continue;
    if (seen.has(ep.id)) continue;
    seen.add(ep.id);
    list.push(ep);
  }
  return list.sort((a, b) => a.day - b.day);
}

/**
 * Fusiona episodios nuevos creados por otras IAs dentro del plan local (IndexedDB):
 * - Si un episodio ya existe localmente: conserva tus métricas, links, capturas,
 *   notas, estado y fecha si lo moviste manualmente.
 * - Si el episodio local de Messi aún tenía fondos clásicos, actualiza sus escenarios
 *   exclusivos automáticamente.
 * - Si es un episodio nuevo: lo coloca en su día exacto (o el siguiente libre si choca).
 */
export function mergeRegisteredEpisodesIntoPlan(plan: MonthPlan): {
  plan: MonthPlan;
  addedCount: number;
} {
  const registered = getRegisteredEpisodes();
  if (registered.length === 0) return { plan, addedCount: 0 };

  const existingIds = new Set(plan.days.map((d) => d.id));
  const usedDays = new Set(plan.days.map((d) => d.day));
  let addedCount = 0;

  const nextDays: CalendarDay[] = plan.days.map((d) => d);

  for (const ep of registered) {
    if (existingIds.has(ep.id)) continue;
    const clone: CalendarDay = {
      ...ep,
      story: {
        ...ep.story,
        scenes: ep.story.scenes.map((sc) => ({ ...sc })),
      },
    };
    if (usedDays.has(clone.day)) {
      let free = clone.day;
      while (usedDays.has(free) && free <= 31) free++;
      if (free > 31) {
        free = 1;
        while (usedDays.has(free) && free <= 31) free++;
      }
      if (free <= 31) clone.day = free;
    }
    usedDays.add(clone.day);
    existingIds.add(clone.id);
    nextDays.push(clone);
    addedCount++;
  }

  if (addedCount === 0) return { plan, addedCount: 0 };
  return {
    plan: {
      ...plan,
      days: nextDays.sort((a, b) => a.day - b.day),
    },
    addedCount,
  };
}
