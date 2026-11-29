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

function integrations(): Integration[] {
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
    {
      name: "Spotify",
      state: env.SPOTIFY_REFRESH_TOKEN ? "connected" : "missing",
      label: env.SPOTIFY_REFRESH_TOKEN ? "Connected" : "Step 5",
      detail: "Powers Now playing. Needs a one-time sign-in to get a refresh token.",
    },
    {
      name: "Uptime monitor",
      state: "missing",
      label: "Step 5",
      detail: "A scheduled Lambda that checks the site and records results in DynamoDB.",
    },
  ];
}

export default async function AdminPage() {
  const [heroItems, expItems, courseItems, projects, hasResumeUpload] = await Promise.all([
    getItems("HERO"),
    getItems("EXPERIENCE"),
    getItems("COURSES"),
    getProjects({ includeHidden: true }),
    resumeExists().catch(() => false),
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
        integrations: <IntegrationsPanel integrations={integrations()} />,
      }}
    />
  );
}
