import { SectionHeading } from "./SectionHeading";

/** Each tile is filled in by step 5; null renders a quiet "not connected" state. */
export type TelemetryData = {
  lastCommit: { message: string; repo: string; sha: string; ago: string } | null;
  lastDeploy: { sha: string; target: string; builtIn: string | null; ago: string } | null;
  latency: { p50Ms: number; cacheHitPercent: number | null } | null;
  nowPlaying: { track: string; artist: string; albumArt: string | null; isPlaying: boolean } | null;
  updatedAgo: string | null;
};

function Tile({ label, source, children }: { label: string; source: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-r border-rule p-5">
      <div className="flex justify-between font-mono text-xs uppercase tracking-[0.06em] text-faint">
        <span>{label}</span>
        <span>{source}</span>
      </div>
      {children}
    </div>
  );
}

function NotConnected() {
  return <div className="mt-3.5 font-mono text-sm text-faint">Not connected yet</div>;
}

export function Telemetry({ data }: { data: TelemetryData }) {
  const { lastCommit, lastDeploy, latency, nowPlaying } = data;
  return (
    <section id="live" aria-labelledby="live-title" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 pt-14 sm:px-10 sm:pt-[88px]">
      <SectionHeading id="live-title" title="Live telemetry" meta={data.updatedAgo ? `updated ${data.updatedAgo}` : undefined} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] border-l border-rule bg-card shadow-card">
        <Tile label="Last commit" source="GitHub">
          {lastCommit ? (
            <>
              <div className="mt-3.5 font-mono text-sm leading-normal">{lastCommit.message}</div>
              <div className="mt-2.5 font-mono text-xs text-faint">
                {lastCommit.repo} · {lastCommit.sha} · {lastCommit.ago}
              </div>
            </>
          ) : (
            <NotConnected />
          )}
        </Tile>
        <Tile label="Last deploy" source="Vercel">
          {lastDeploy ? (
            <>
              <div className="mt-3.5 flex items-center gap-2 font-mono text-sm font-medium text-ok-text">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ok-bar" />
                Ready
              </div>
              <div className="mt-2 font-mono text-sm">
                {lastDeploy.sha} → {lastDeploy.target}
              </div>
              <div className="mt-2.5 font-mono text-xs text-faint">
                {lastDeploy.builtIn ? `built in ${lastDeploy.builtIn} · ` : ""}
                {lastDeploy.ago}
              </div>
            </>
          ) : (
            <NotConnected />
          )}
        </Tile>
        <Tile label="API latency" source="this site">
          {latency ? (
            <>
              <div className="mt-2.5 font-mono text-[40px] font-light leading-tight tracking-[-0.03em]">
                {latency.p50Ms}
                <span className="text-lg text-faint"> ms</span>
              </div>
              <div className="mt-2.5 font-mono text-xs text-faint">
                p50 · /api/db
                {latency.cacheHitPercent !== null ? ` · cache hit ${latency.cacheHitPercent}%` : ""}
              </div>
            </>
          ) : (
            <NotConnected />
          )}
        </Tile>
        <Tile label="Now playing" source="Spotify">
          {nowPlaying ? (
            <div className="mt-3.5 flex items-center gap-3">
              {nowPlaying.albumArt ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={nowPlaying.albumArt} alt="" width={44} height={44} className="h-11 w-11 flex-none rounded" />
              ) : (
                <div aria-hidden="true" className="h-11 w-11 flex-none rounded bg-placeholder" />
              )}
              <div className="min-w-0">
                <div className="truncate text-[15px] font-medium">{nowPlaying.track}</div>
                <div className="mt-0.5 truncate text-[13px] text-muted">
                  {nowPlaying.artist}
                  {nowPlaying.isPlaying ? "" : " · last played"}
                </div>
              </div>
            </div>
          ) : (
            <NotConnected />
          )}
        </Tile>
      </div>
    </section>
  );
}
