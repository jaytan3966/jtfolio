import type { Metadata } from "next";
import { SITE } from "@/config/site";
import { getItems } from "@/lib/db";
import {
  HERO_NAME,
  compareExperiences,
  getProjects,
  normalizeCourse,
  normalizeExperience,
  normalizeHero,
} from "@/lib/content";
import { relativeTime } from "@/lib/format";
import { resumeExists } from "@/lib/s3";
import { spotifyConfigured, spotifyConnectedAt } from "@/lib/spotify";
import { getUptime, type Uptime } from "@/lib/telemetry";
import { AdminShell } from "./_components/AdminShell";
import { CoursesTable } from "./_components/CoursesTable";
import { ExperienceEditor } from "./_components/ExperienceEditor";
import { HeroEditor } from "./_components/HeroEditor";
import { IntegrationsPanel, type Integration } from "./_components/IntegrationsPanel";
import { ProjectsTable } from "./_components/ProjectsTable";
import { ResumePanel } from "./_components/ResumePanel";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

// Always read live from DynamoDB so the admin never shows a cached copy.
export const dynamic = "force-dynamic";

function integrations(spotifyAt: string | null, uptime: Uptime | null): Integration[] {
  const env = process.env;
  return [
    {
      name: "GitHub",
      state: env.GITHUB_TOKEN ? "connected" : "partial",
      label: env.GITHUB_TOKEN ? "Token set" : "No token",
      detail: env.GITHUB_TOKEN
        ? "Repos and commit activity, authenticated."
        : "Works without a token (repo list is cached for 10 minutes), but GITHUB_TOKEN raises the rate limit.",
    },
    {
      name: "AWS (DynamoDB + S3)",
      state: env.S3_BUCKET ? "connected" : "partial",
      label: env.S3_BUCKET ? "Connected" : "S3_BUCKET not set",
      detail: env.S3_BUCKET
        ? "Content in DynamoDB, images and résumé in S3."
        : "Content reads work. Uploads need S3_BUCKET set in this environment.",
    },
    {
      name: "Resend",
      state: env.RESEND_API_KEY && env.MY_EMAIL ? "connected" : "missing",
      label: env.RESEND_API_KEY && env.MY_EMAIL ? "Connected" : "Not set",
      detail: "Delivers contact form messages to your inbox.",
    },
    spotifyCard(spotifyAt),
    uptimeCard(uptime),
  ];
}

function spotifyCard(connectedAt: string | null): Integration {
  if (!spotifyConfigured()) {
    return {
      name: "Spotify",
      state: "missing",
      label: "Not set up",
      detail:
        "Create an app at developer.spotify.com, add this site’s /api/admin/spotify/callback as a Redirect URI, then set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.",
    };
  }
  if (!connectedAt) {
    return {
      name: "Spotify",
      state: "partial",
      label: "Not connected",
      detail: "Keys are set. Sign in once to let the site read what you’re playing (read-only).",
      action: { kind: "link", href: "/api/admin/spotify/login", label: "Connect Spotify" },
    };
  }
  return {
    name: "Spotify",
    state: "connected",
    label: "Connected",
    detail: `Now playing is live. Connected ${connectedAt === "unknown" ? "" : relativeTime(connectedAt)}.`.trim(),
    action: { kind: "spotify-disconnect" },
  };
}

function uptimeCard(uptime: Uptime | null): Integration {
  if (!uptime?.lastCheckAt) {
    return {
      name: "Uptime monitor",
      state: "missing",
      label: "Not deployed",
      detail: "Deploy the checker in infra/uptime-checker (a scheduled Lambda). Until it reports in, the uptime card stays empty.",
    };
  }
  const stale = Date.now() - Date.parse(uptime.lastCheckAt) > 20 * 60_000;
  return {
    name: "Uptime monitor",
    state: stale ? "partial" : "connected",
    label: stale ? "No recent checks" : "Running",
    detail: `Last check ${relativeTime(uptime.lastCheckAt)}${uptime.lastCheckOk === false ? " failed" : " passed"}. ${uptime.percent.toFixed(2)}% over 90 days.`,
  };
}

const SPOTIFY_NOTICES: Record<string, string> = {
  connected: "Spotify is connected. Now playing will show on the site within a minute.",
  denied: "Spotify sign-in was cancelled.",
  "state-mismatch": "Spotify sign-in couldn’t be verified. Start again from Connect Spotify.",
  error: "Spotify sign-in failed. Check that the Redirect URI in your Spotify app matches this site exactly.",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ spotify?: string }> }) {
  const [heroItems, expItems, courseItems, projects, hasResumeUpload, spotifyAt, uptime, params] = await Promise.all([
    getItems("HERO"),
    getItems("EXPERIENCE"),
    getItems("COURSES"),
    getProjects({ includeHidden: true }),
    resumeExists().catch(() => false),
    spotifyConnectedAt().catch(() => null),
    getUptime(),
    searchParams,
  ]);

  const hero = normalizeHero(heroItems.find((i) => i.name === HERO_NAME) ?? heroItems[0]);
  const experiences = expItems.map((i) => normalizeExperience(i)).sort(compareExperiences);
  const courses = courseItems.map(normalizeCourse).sort((a, b) => b.rigor - a.rigor || a.code.localeCompare(b.code));
  const now = Date.now();
  const lastCommit = Object.fromEntries(projects.map((p) => [p.repo, relativeTime(p.pushedAt, now)]));
  const missingDates = experiences.filter((e) => !e.start).length;

  return (
    <AdminShell
      counts={{
        experience: missingDates ? `${missingDates} undated` : String(experiences.length),
        projects: `${projects.filter((p) => p.show).length}/${projects.length}`,
        courses: String(courses.length),
      }}
      panels={{
        hero: <HeroEditor hero={hero} />,
        experience: <ExperienceEditor experiences={experiences} />,
        projects: <ProjectsTable projects={projects} lastCommit={lastCommit} />,
        courses: <CoursesTable courses={courses} shownOnSite={SITE.coursesShown} />,
        resume: <ResumePanel hasUpload={hasResumeUpload} />,
        integrations: (
          <IntegrationsPanel
            integrations={integrations(spotifyAt, uptime)}
            notice={params.spotify ? SPOTIFY_NOTICES[params.spotify] ?? null : null}
          />
        ),
      }}
    />
  );
}
