import { SECTIONS } from "@/config/site";
import { getCourses, getExperiences, getHero, getProjects } from "@/lib/content";
import { relativeTime } from "@/lib/format";
import { EducationAndContact } from "./components/site/EducationAndContact";
import { ExperienceList } from "./components/site/ExperienceList";
import { Hero } from "./components/site/Hero";
import { ProjectList, type ProjectRow } from "./components/site/ProjectList";
import { SiteHeader } from "./components/site/SiteHeader";
import { Telemetry } from "./components/site/Telemetry";
import { getTelemetry, getUptime } from "@/lib/telemetry";

/*
 * Rendered on the server from DynamoDB + GitHub and cached. Admin edits bust
 * the cache right away (revalidateTag in lib/db); otherwise it refreshes every
 * 5 minutes. The live strip starts from this snapshot and then polls
 * /api/telemetry every minute in the browser.
 */
export const revalidate = 300;

export default async function Home() {
  const [hero, experiences, projects, courses, telemetry, uptime] = await Promise.all([
    getHero(),
    getExperiences(),
    getProjects(),
    getCourses(),
    getTelemetry(),
    getUptime(),
  ]);

  const now = Date.now();
  const projectRows: ProjectRow[] = projects.map((p) => ({
    repo: p.repo,
    name: p.name,
    description: p.description,
    topics: p.topics,
    url: p.url,
    gifUrl: p.gifUrl,
    liveUrl: p.liveUrl,
    status: p.status,
    lastCommit: relativeTime(p.pushedAt, now),
  }));

  const palette = {
    sections: SECTIONS.map((s) => ({ id: s.id, label: s.label })),
    projects: projects.map((p) => ({ repo: p.repo, name: p.name, status: p.status })),
    experiences: experiences.map((e, i) => ({
      name: e.name,
      company: e.company,
      version: `v${experiences.length - i}`,
    })),
  };

  return (
    <>
      <SiteHeader palette={palette} />
      <main>
        <Hero hero={hero} uptime={uptime} />
        <Telemetry initial={telemetry} />
        <ProjectList projects={projectRows} />
        <ExperienceList experiences={experiences} />
        <EducationAndContact courses={courses} offHours={hero.offHours} />
      </main>
      <footer className="mx-auto max-w-[1240px] px-5 pb-8 pt-16 sm:px-10 sm:pb-10 sm:pt-24">
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-rule pt-5 font-mono text-xs text-faint">
          <span>Served by Vercel · data from DynamoDB + S3</span>
          <span>© {new Date().getFullYear()} Jayden Tan</span>
        </div>
      </footer>
    </>
  );
}
