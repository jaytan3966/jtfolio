/**
 * Live data for the telemetry strip and uptime card. Each source is cached on
 * its own schedule and fails independently: a broken source renders as
 * "Not connected yet" instead of taking the page down.
 */
import { unstable_cache } from "next/cache";
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { GITHUB_USER, getReposCached } from "./content";
import { TABLE_NAME, docClient, getItems } from "./db";
import { getNowPlaying, type NowPlaying } from "./spotify";

export type LastCommit = { message: string; repo: string; sha: string; url: string; at: string };
export type LastDeploy = { sha: string; message: string | null; target: string; ref: string | null; builtAt: string | null };
export type Latency = { medianMs: number; samples: number };
export type UptimeDay = "ok" | "degraded" | "down" | "none";
export type Uptime = {
  percent: number;
  days: UptimeDay[];
  lastCheckAt: string | null;
  lastCheckOk: boolean | null;
};

export type Telemetry = {
  lastCommit: LastCommit | null;
  lastDeploy: LastDeploy | null;
  latency: Latency | null;
  nowPlaying: NowPlaying | null;
  generatedAt: string;
};

async function settle<T>(label: string, fn: () => Promise<T | null>): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    console.error(`telemetry: ${label} failed`, err);
    return null;
  }
}

// ---------- GitHub: newest commit on the most recently pushed repo ----------

async function fetchLastCommit(): Promise<LastCommit | null> {
  const repos = await getReposCached();
  const repo = [...repos].sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))[0];
  if (!repo) return null;
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${repo.name}/commits?per_page=1`, { headers });
  if (!res.ok) throw new Error(`GitHub commits responded ${res.status}`);
  const [c] = (await res.json()) as {
    sha: string;
    html_url: string;
    commit: { message: string; committer?: { date?: string }; author?: { date?: string } };
  }[];
  if (!c) return null;
  return {
    message: c.commit.message.split("\n")[0],
    repo: repo.name,
    sha: c.sha.slice(0, 7),
    url: c.html_url,
    at: c.commit.committer?.date ?? c.commit.author?.date ?? repo.pushed_at,
  };
}

const getLastCommitCached = unstable_cache(fetchLastCommit, ["telemetry-last-commit"], {
  tags: ["github"],
  revalidate: 300,
});

// ---------- Vercel: the deployment serving this request ----------

/** Vercel exposes these system env vars on every deployment; locally they're absent. */
function lastDeploy(): LastDeploy | null {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (!sha) return null;
  return {
    sha: sha.slice(0, 7),
    message: process.env.VERCEL_GIT_COMMIT_MESSAGE?.split("\n")[0] ?? null,
    target: process.env.VERCEL_ENV ?? "production",
    ref: process.env.VERCEL_GIT_COMMIT_REF ?? null,
    builtAt: process.env.BUILD_TIME ?? null,
  };
}

// ---------- Latency: a real, uncached DynamoDB read ----------

async function measureLatency(): Promise<Latency> {
  const samples: number[] = [];
  for (let i = 0; i < 3; i++) {
    const start = performance.now();
    await getItems("HERO");
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return { medianMs: Math.round(samples[1]), samples: samples.length };
}

// At most three tiny reads a minute, however much traffic the page gets.
const getLatencyCached = unstable_cache(measureLatency, ["telemetry-latency"], { revalidate: 60 });

// ---------- Spotify ----------

const getNowPlayingCached = unstable_cache(getNowPlaying, ["telemetry-now-playing"], {
  tags: ["spotify"],
  revalidate: 30,
});

export async function getTelemetry(): Promise<Telemetry> {
  const [lastCommit, latency, nowPlaying] = await Promise.all([
    settle("last commit", getLastCommitCached),
    settle("latency", getLatencyCached),
    settle("now playing", getNowPlayingCached),
  ]);
  return { lastCommit, lastDeploy: lastDeploy(), latency, nowPlaying, generatedAt: new Date().toISOString() };
}

// ---------- Uptime (written by the uptime-checker Lambda) ----------

export const UPTIME_ENTITY = "UPTIME";
const UPTIME_DAYS = 90;

/** A day with any failed check is degraded; under 90% successful checks is down. */
export function classifyDay(checks: number, ok: number): UptimeDay {
  if (!checks) return "none";
  if (ok === checks) return "ok";
  return ok / checks < 0.9 ? "down" : "degraded";
}

async function fetchUptime(): Promise<Uptime | null> {
  const today = new Date();
  const from = new Date(today.getTime() - (UPTIME_DAYS - 1) * 86_400_000).toISOString().slice(0, 10);
  const res = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "entityType = :e AND #n >= :from",
      ExpressionAttributeNames: { "#n": "name" },
      ExpressionAttributeValues: { ":e": UPTIME_ENTITY, ":from": from },
    }),
  );
  const items = (res.Items ?? []) as { name: string; checks?: number; ok?: number; lastCheckAt?: string; lastOk?: boolean }[];
  if (items.length === 0) return null;

  const byDay = new Map(items.map((i) => [i.name, i]));
  const days: UptimeDay[] = [];
  let checks = 0;
  let ok = 0;
  for (let d = UPTIME_DAYS - 1; d >= 0; d--) {
    const key = new Date(today.getTime() - d * 86_400_000).toISOString().slice(0, 10);
    const item = byDay.get(key);
    days.push(classifyDay(item?.checks ?? 0, item?.ok ?? 0));
    checks += item?.checks ?? 0;
    ok += item?.ok ?? 0;
  }
  const latest = [...items].sort((a, b) => (a.lastCheckAt ?? "").localeCompare(b.lastCheckAt ?? "")).pop();
  return {
    percent: checks ? (ok / checks) * 100 : 0,
    days,
    lastCheckAt: latest?.lastCheckAt ?? null,
    lastCheckOk: typeof latest?.lastOk === "boolean" ? latest.lastOk : null,
  };
}

export const getUptime = unstable_cache(() => settle("uptime", fetchUptime), ["telemetry-uptime"], {
  tags: ["uptime"],
  revalidate: 300,
});
