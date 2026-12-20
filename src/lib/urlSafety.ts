/**
 * Valida que los enlaces publicados sean estrictamente http(s)
 * para evitar esquemas peligrosos (javascript:, data:, etc.).
 */
export function sanitizePublishedUrl(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}
