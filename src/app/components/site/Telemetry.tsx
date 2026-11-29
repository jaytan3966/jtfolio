"use client";
import { useEffect, useRef, useState } from "react";
import type { Telemetry as TelemetryData } from "@/lib/telemetry";
import { relativeTime } from "@/lib/format";
import { SectionHeading } from "./SectionHeading";

const POLL_MS = 60_000;

/** Briefly highlights a tile when its value changes between polls. */
function useFlash(value: unknown): boolean {
  const key = JSON.stringify(value);
  const prev = useRef(key);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (prev.current === key) return;
    prev.current = key;
    setFlash(true);
    const t = window.setTimeout(() => setFlash(false), 1200);
    return () => window.clearTimeout(t);
  }, [key]);
  return flash;
}

function Tile({
  label,
  source,
  value,
  children,
}: {
  label: string;
  source: string;
  value: unknown;
  children: React.ReactNode;
}) {
  const flash = useFlash(value);
  return (
    <div className={`border-b border-r border-rule p-5 ${flash ? "tile-flash" : ""}`}>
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

export function Telemetry({ initial }: { initial: TelemetryData }) {
  const [data, setData] = useState(initial);
  const [fetchedAt, setFetchedAt] = useState(() => Date.parse(initial.generatedAt));
  // Starts at the server's clock so the first client render matches the HTML.
  const [now, setNow] = useState(() => Date.parse(initial.generatedAt));

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/telemetry");
        if (!res.ok) return;
        const next = (await res.json()) as TelemetryData;
        if (!cancelled) {
          setData(next);
          setFetchedAt(Date.now());
        }
      } catch {
        // keep showing the last good data
      }
    };
    refresh();
    const poll = window.setInterval(refresh, POLL_MS);
    const tick = window.setInterval(() => setNow(Date.now()), 5_000);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    setNow(Date.now());
    return () => {
      cancelled = true;
      window.clearInterval(poll);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const { lastCommit, lastDeploy, latency, nowPlaying } = data;
  const updated = relativeTime(new Date(fetchedAt).toISOString(), Math.max(now, fetchedAt));

  return (
    <section id="live" aria-labelledby="live-title" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 pt-14 sm:px-10 sm:pt-[88px]">
      <SectionHeading id="live-title" title="Live telemetry" meta={`updated ${updated}`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-l border-rule bg-card shadow-card">
        <Tile label="Last commit" source="GitHub" value={lastCommit}>
          {lastCommit ? (
            <>
              <a
                href={lastCommit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 line-clamp-2 block font-mono text-sm leading-normal decoration-1 underline-offset-[3px] hover:underline"
              >
                {lastCommit.message}
              </a>
              <div className="mt-2.5 font-mono text-xs text-faint">
                {lastCommit.repo} · {lastCommit.sha} · {relativeTime(lastCommit.at, now)}
              </div>
            </>
          ) : (
            <NotConnected />
          )}
        </Tile>

        <Tile label="Last deploy" source="Vercel" value={lastDeploy}>
          {lastDeploy ? (
            <>
              <div className="mt-3.5 flex items-center gap-2 font-mono text-sm font-medium text-ok-text">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ok-bar" />
                Ready
              </div>
              <div className="mt-2 truncate font-mono text-sm" title={lastDeploy.message ?? undefined}>
                {lastDeploy.sha} → {lastDeploy.target}
              </div>
              <div className="mt-2.5 font-mono text-xs text-faint">
                {lastDeploy.ref ? `${lastDeploy.ref} · ` : ""}
                {lastDeploy.builtAt ? `deployed ${relativeTime(lastDeploy.builtAt, now)}` : "deployed"}
              </div>
            </>
          ) : (
            <NotConnected />
          )}
        </Tile>

        <Tile label="API latency" source="this site" value={latency?.medianMs}>
          {latency ? (
            <>
              <div className="mt-2.5 font-mono text-[40px] font-light leading-tight tracking-[-0.03em]">
                {latency.medianMs}
                <span className="text-lg text-faint"> ms</span>
              </div>
              <div className="mt-2.5 font-mono text-xs text-faint">DynamoDB read · median of {latency.samples}</div>
            </>
          ) : (
            <NotConnected />
          )}
        </Tile>

        <Tile label="On repeat" source="Spotify" value={nowPlaying}>
          {nowPlaying ? (
            <a
              href={nowPlaying.url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-3.5 flex items-center gap-3"
            >
              {nowPlaying.albumArt ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={nowPlaying.albumArt} alt="" width={44} height={44} className="h-11 w-11 flex-none rounded shadow-card transition-transform duration-200 group-hover:scale-[1.06]" />
              ) : (
                <div aria-hidden="true" className="h-11 w-11 flex-none rounded bg-placeholder" />
              )}
              <div className="min-w-0">
                <div className="truncate text-[15px] font-medium">
                  <span className="link-slide">{nowPlaying.track}</span>
                </div>
                <div className="mt-0.5 truncate text-[13px] text-muted">
                  {nowPlaying.artist}
                                  </div>
              </div>
              {nowPlaying.isPlaying && (
                <span aria-hidden="true" className="eq ml-auto flex h-4 flex-none items-end gap-[3px]">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
              )}
            </a>
          ) : (
            <NotConnected />
          )}
        </Tile>
      </div>
    </section>
  );
}
