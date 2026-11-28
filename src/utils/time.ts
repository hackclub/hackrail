// last day to submit projects
export const DEADLINE = new Date("2026-12-15T23:59:59Z");

export function formatSeconds(s?: number) {
  if (!s || s <= 0) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}
