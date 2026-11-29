export type UptimeDay = "ok" | "degraded" | "down" | "none";
export type Uptime = { percent: number; days: UptimeDay[] };

const DAYS = 90;

const BAR: Record<UptimeDay, string> = {
  ok: "bg-ok-bar",
  degraded: "bg-warn-bar",
  down: "bg-danger",
  none: "bg-rule-strong",
};

/** 90-day uptime. Renders an empty, clearly-labelled state until monitoring exists (step 5). */
export function UptimeCard({ uptime }: { uptime: Uptime | null }) {
  const days: UptimeDay[] = uptime?.days.slice(-DAYS) ?? [];
  while (days.length < DAYS) days.unshift("none");
  const counts = days.reduce<Record<UptimeDay, number>>(
    (acc, d) => ({ ...acc, [d]: acc[d] + 1 }),
    { ok: 0, degraded: 0, down: 0, none: 0 },
  );
  const label = uptime
    ? `Daily uptime for the last 90 days: ${counts.ok} operational, ${counts.degraded} degraded, ${counts.down} down`
    : "Uptime monitoring isn't connected yet";

  return (
    <div className="rounded-xl border border-rule bg-card p-6 shadow-card">
      <div className="text-sm text-muted">Site uptime, last 90 days</div>
      <div className="mt-3 font-mono text-[56px] font-light leading-none tracking-[-0.04em]">
        {uptime ? `${uptime.percent.toFixed(2)}%` : "—"}
      </div>
      <div role="img" aria-label={label} className="mt-5 flex h-8 gap-0.5">
        {days.map((d, i) => (
          <span
            key={i}
            className={`uptime-bar flex-1 rounded-[1px] ${BAR[d]}`}
            style={{ animationDelay: `${i * 6}ms` }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-xs text-faint">
        <span>90 days ago</span>
        <span>{uptime ? "Today" : "Not connected yet"}</span>
      </div>
    </div>
  );
}
