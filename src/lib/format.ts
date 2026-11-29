const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-06" → "Jun 2026" */
export function formatMonth(ym: string): string {
  const [year, month] = ym.split("-");
  return `${MONTHS[Number(month) - 1] ?? ""} ${year}`.trim();
}

/** "Jun 2026 – Sep 2026", "Sep 2024 – Present", or null when no start date. */
export function dateRange(e: { start: string | null; end: string | null; current: boolean }): string | null {
  if (!e.start) return null;
  const start = formatMonth(e.start);
  if (e.current) return `${start} – Present`;
  if (e.end && e.end !== e.start) return `${start} – ${formatMonth(e.end)}`;
  return start;
}

/** "2h ago", "3d ago", "5w ago", "4mo ago", "2y ago". */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "";
  const s = Math.max(0, Math.round((now - then) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 14) return `${d}d ago`;
  const w = Math.round(d / 7);
  if (d < 60) return `${w}w ago`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.round(d / 365)}y ago`;
}
