import { SECTIONS } from "@/config/site";
import { getCourses, getExperiences, getHero, getProjects } from "@/lib/content";
import { relativeTime } from "@/lib/format";
import { EducationAndContact } from "./components/site/EducationAndContact";
import { ExperienceList } from "./components/site/ExperienceList";
import { Hero } from "./components/site/Hero";
import { ProjectList, type ProjectRow } from "./components/site/ProjectList";
import { SiteHeader } from "./components/site/SiteHeader";
import { Telemetry, type TelemetryData } from "./components/site/Telemetry";

/*
 * Rendered on the server from DynamoDB + GitHub and cached. Admin edits bust
 * the cache right away (revalidateTag in lib/db); otherwise it refreshes every
 * 5 minutes so GitHub activity shows up without a deploy.
 */
export const revalidate = 300;

// Filled in by step 5 (live data). Until then every tile shows "Not connected yet".
const TELEMETRY: TelemetryData = {
  lastCommit: null,
  lastDeploy: null,
  latency: null,
  nowPlaying: null,
  updatedAgo: null,
};

export default async function Home() {
  const [hero, experiences, projects, courses] = await Promise.all([
    getHero(),
    getExperiences(),
    getProjects(),
    getCourses(),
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
        <Hero hero={hero} uptime={null} />
        <Telemetry data={TELEMETRY} />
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
