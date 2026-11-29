/**
 * Typed content models and server-side readers for the public site and admin.
 *
 * Every field added in the redesign is optional in DynamoDB and gets a default
 * here, so items written before the redesign keep working unchanged.
 */
import { unstable_cache } from "next/cache";
import { DynamoDBItem, getItemsCached } from "./db";

// ---------- shared helpers ----------

const S3_PUBLIC_BUCKET = process.env.S3_BUCKET || "jtfolio-imgs";

export function publicS3Url(key: string): string {
  return `https://${S3_PUBLIC_BUCKET}.s3.amazonaws.com/${key}`;
}

/** "YYYY-MM" month strings, e.g. "2026-06". */
export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function currentMonth(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function strOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function month(value: unknown): string | null {
  return typeof value === "string" && MONTH_PATTERN.test(value) ? value : null;
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

// ---------- experience ----------

export type Experience = {
  /** DynamoDB key. Also the S3 logo filename, so it never changes after creation. */
  name: string;
  /** Display name. Falls back to `name` with dashes turned into spaces. */
  company: string;
  title: string;
  description: string;
  skills: string[];
  href: string;
  /** "YYYY-MM", or null until it's filled in from the admin. */
  start: string | null;
  end: string | null;
  current: boolean;
  /** Starts after this month, e.g. an offer you haven't started yet. */
  upcoming: boolean;
  /** Drafts are hidden from the public site. Existing items count as published. */
  published: boolean;
  /** Manual position set from the admin; overrides the date-based order. */
  order: number | null;
  /** Legacy ordering from the old admin, used only as a tie-breaker. */
  rank: number | null;
  logoUrl: string;
};

export function normalizeExperience(item: DynamoDBItem, now = new Date()): Experience {
  const start = month(item.start);
  return {
    name: item.name,
    company: strOrNull(item.company) ?? item.name.replace(/-/g, " "),
    title: str(item.title),
    description: str(item.description),
    skills: strings(item.skills),
    href: str(item.href),
    start,
    end: month(item.end),
    current: bool(item.current, false),
    upcoming: start !== null && start > currentMonth(now),
    published: bool(item.published, true),
    order: num(item.order),
    rank: num(item.rank),
    logoUrl: publicS3Url(`jtfolio-experience/${item.name}.png`),
  };
}

/**
 * Manual order (if set) wins. Otherwise: current roles first, then newest
 * start date, then undated roles by their legacy rank.
 */
export function compareExperiences(a: Experience, b: Experience): number {
  if (a.order !== null || b.order !== null) {
    if (a.order === null) return 1;
    if (b.order === null) return -1;
    if (a.order !== b.order) return a.order - b.order;
  }
  if (a.current !== b.current) return a.current ? -1 : 1;
  if (a.start && b.start && a.start !== b.start) return a.start < b.start ? 1 : -1;
  if (!!a.start !== !!b.start) return a.start ? -1 : 1;
  const ra = a.rank ?? Number.MAX_SAFE_INTEGER;
  const rb = b.rank ?? Number.MAX_SAFE_INTEGER;
  if (ra !== rb) return ra - rb;
  return a.company.localeCompare(b.company);
}

export async function getExperiences({ includeDrafts = false } = {}): Promise<Experience[]> {
  const items = await getItemsCached("EXPERIENCE");
  return items
    .map((item) => normalizeExperience(item))
    .filter((e) => includeDrafts || e.published)
    .sort(compareExperiences);
}

// ---------- courses ----------

export type Course = {
  name: string;
  /** "CMPSC130A" displayed as "CMPSC 130A". */
  code: string;
  title: string;
  description: string;
  lessons: string[];
  href: string;
  rigor: number;
  published: boolean;
  imageUrl: string;
};

export function normalizeCourse(item: DynamoDBItem): Course {
  return {
    name: item.name,
    code: item.name.replace(/^([A-Za-z]+)\s*(\d.*)$/, "$1 $2"),
    title: str(item.courseTitle),
    description: str(item.description),
    lessons: strings(item.lessons),
    href: str(item.href),
    rigor: num(item.rigor) ?? 0,
    published: bool(item.published, true),
    imageUrl: publicS3Url(`jtfolio-courses/${item.name}.png`),
  };
}

export async function getCourses({ includeDrafts = false } = {}): Promise<Course[]> {
  const items = await getItemsCached("COURSES");
  return items
    .map(normalizeCourse)
    .filter((c) => includeDrafts || c.published)
    .sort((a, b) => b.rigor - a.rigor || a.code.localeCompare(b.code));
}

// ---------- hero ----------

export const HERO_NAME = "main";

export type Hero = {
  /** One-line hook under your name. */
  hook: string | null;
  /** Small " · "-separated facts line. */
  facts: string | null;
  offHours: string | null;
  photoUrl: string | null;
  /** The old free-form paragraphs, kept as a fallback until hook/facts are set. */
  paragraphs: string[];
};

export function normalizeHero(item: DynamoDBItem | undefined): Hero {
  const photoKey = strOrNull(item?.photoKey);
  return {
    hook: strOrNull(item?.hook),
    facts: strOrNull(item?.facts),
    offHours: strOrNull(item?.offHours),
    photoUrl: photoKey ? publicS3Url(photoKey) : null,
    paragraphs: strings(item?.paragraphs),
  };
}

export async function getHero(): Promise<Hero> {
  const items = await getItemsCached("HERO");
  return normalizeHero(items.find((i) => i.name === HERO_NAME) ?? items[0]);
}

// ---------- projects (GitHub + PROJECT overrides) ----------

export const GITHUB_USER = "jaytan3966";
const GITHUB_REVALIDATE_SECONDS = 600;
const ACTIVE_WINDOW_DAYS = 30;

export type ProjectStatus = "active" | "stable" | "archived";
export const PROJECT_STATUSES: readonly ProjectStatus[] = ["active", "stable", "archived"];

type GitHubRepo = {
  name: string;
  description: string | null;
  created_at: string;
  pushed_at: string;
  topics?: string[];
  html_url: string;
  homepage: string | null;
  archived: boolean;
};

export type Project = {
  /** GitHub repo name; also the PROJECT override's DynamoDB key. */
  repo: string;
  /** Display name (override, or the repo name). */
  name: string;
  description: string;
  topics: string[];
  url: string;
  /** Demo GIF/image. The repo's GitHub "homepage" field is used for this. */
  gifUrl: string | null;
  /** Optional link to a deployed site, set from the admin. */
  liveUrl: string | null;
  createdAt: string;
  pushedAt: string;
  status: ProjectStatus;
  /** What the status would be without an override. */
  autoStatus: ProjectStatus;
  statusOverridden: boolean;
  show: boolean;
  pinned: boolean;
  order: number | null;
};

function httpUrlOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function autoStatusFor(repo: GitHubRepo, now: Date): ProjectStatus {
  if (repo.archived) return "archived";
  const pushed = Date.parse(repo.pushed_at);
  const ageDays = (now.getTime() - pushed) / 86_400_000;
  return Number.isFinite(ageDays) && ageDays <= ACTIVE_WINDOW_DAYS ? "active" : "stable";
}

async function fetchRepos(): Promise<GitHubRepo[]> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const res = await fetch(
    `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`,
    { headers },
  );
  if (!res.ok) throw new Error(`GitHub responded ${res.status}`);
  return (await res.json()) as GitHubRepo[];
}

/** Repo list shared across visitors; GitHub is asked at most every 10 minutes. */
export const getReposCached = unstable_cache(fetchRepos, ["github-repos", GITHUB_USER], {
  tags: ["github"],
  revalidate: GITHUB_REVALIDATE_SECONDS,
});

export function mergeProject(repo: GitHubRepo, override: DynamoDBItem | undefined, now = new Date()): Project {
  const autoStatus = autoStatusFor(repo, now);
  const forced = PROJECT_STATUSES.find((s) => s === override?.status) ?? null;
  return {
    repo: repo.name,
    name: strOrNull(override?.displayName) ?? repo.name,
    description: strOrNull(override?.description) ?? repo.description ?? "",
    topics: repo.topics ?? [],
    url: repo.html_url,
    gifUrl: httpUrlOrNull(override?.gifUrl) ?? httpUrlOrNull(repo.homepage),
    liveUrl: httpUrlOrNull(override?.liveUrl),
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
    status: forced ?? autoStatus,
    autoStatus,
    statusOverridden: forced !== null,
    // Repos without an override stay visible, matching the old site.
    show: bool(override?.show, true),
    pinned: bool(override?.pinned, false),
    order: num(override?.order),
  };
}

/** Pinned first (by their manual order), then most recently pushed. */
export function compareProjects(a: Project, b: Project): number {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
  if (a.pinned && b.pinned && a.order !== b.order) {
    return (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER);
  }
  return Date.parse(b.pushedAt) - Date.parse(a.pushedAt);
}

export async function getProjects({ includeHidden = false } = {}): Promise<Project[]> {
  let repos: GitHubRepo[] = [];
  try {
    repos = await getReposCached();
  } catch (err) {
    // A GitHub outage shouldn't take the page down; the section just renders empty.
    console.error("getProjects: GitHub fetch failed", err);
  }
  const overrides = new Map((await getItemsCached("PROJECT")).map((o) => [o.name, o]));
  return repos
    .map((repo) => mergeProject(repo, overrides.get(repo.name)))
    .filter((p) => includeHidden || p.show)
    .sort(compareProjects);
}
