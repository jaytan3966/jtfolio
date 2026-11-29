"use client";
import { useEffect, useId, useState } from "react";
import type { ProjectStatus } from "@/lib/content";
import { OPEN_PROJECT_EVENT } from "./CommandPalette";
import { ArrowUpRightIcon, ChevronIcon } from "./icons";
import { SectionHeading } from "./SectionHeading";
import { STATUS_LABEL, STATUS_TEXT, StatusDot } from "./StatusDot";
import { usePresence } from "./usePresence";

export type ProjectRow = {
  repo: string;
  name: string;
  description: string;
  topics: string[];
  url: string;
  gifUrl: string | null;
  liveUrl: string | null;
  status: ProjectStatus;
  /** Pre-formatted on the server ("3d ago") so it matches after hydration. */
  lastCommit: string;
};

function Demo({ project }: { project: ProjectRow }) {
  if (!project.gifUrl) return null;
  return (
    // Remote GIFs from Giphy/Tenor; next/image can't optimize animated GIFs anyway.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={project.gifUrl}
      alt={`Demo of ${project.name}`}
      loading="lazy"
      // Natural aspect ratio so nothing gets cropped; very tall GIFs are capped and letterboxed.
      className="block h-auto max-h-[480px] w-full rounded-[10px] border border-rule bg-placeholder object-contain shadow-card"
    />
  );
}

function Row({ project, open, onToggle }: { project: ProjectRow; open: boolean; onToggle: () => void }) {
  const panelId = useId();
  // Kept mounted through the collapse animation, then removed (so GIFs stop loading).
  const presence = usePresence(open, 180);
  return (
    <div id={`proj-${project.repo}`} className="scroll-mt-28 border-b border-rule">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="group -mx-2 flex min-h-[60px] w-[calc(100%+16px)] flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-3 py-3.5 text-left transition-colors hover:bg-chip/45"
      >
        <StatusDot status={project.status} />
        <span className="min-w-0 flex-[1_1_200px] text-base font-medium transition-transform duration-200 group-hover:translate-x-0.5">{project.name}</span>
        <span className="font-mono text-xs text-faint">last commit {project.lastCommit}</span>
        <span className={`w-[76px] text-right font-mono text-xs font-medium ${STATUS_TEXT[project.status]}`}>
          {STATUS_LABEL[project.status]}
        </span>
        <ChevronIcon
          className={`nudge h-4 w-4 flex-none text-faint transition-[rotate,translate,color] duration-200 group-hover:text-ink ${
            open ? "rotate-180 group-hover:-translate-y-px" : "group-hover:translate-y-px"
          }`}
        />
      </button>
      {presence.mounted && (
        <div className={presence.closing ? "panel-collapse" : "panel-expand"}>
        <div>
        <div id={panelId} className="project-panel flex items-start gap-8 pb-6 pl-7 pr-1">
          <div className="min-w-0 max-w-[640px] flex-[1_1_360px]">
            {project.description && <p className="text-[15px] leading-relaxed text-muted">{project.description}</p>}
            {/* On phones the demo sits right under the description. */}
            <div className="mt-3.5 lg:hidden">
              <Demo project={project} />
            </div>
            {project.topics.length > 0 && (
              <ul aria-label="Tech" className="mt-3.5 flex flex-wrap gap-1.5">
                {project.topics.map((t) => (
                  <li key={t} className="rounded bg-chip px-2 py-0.5 font-mono text-xs text-chip-ink">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-1.5 flex flex-wrap gap-x-5">
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="arrow-nudge group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent-text"
              >
                <span className="link-slide">View source</span> <ArrowUpRightIcon />
              </a>
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="arrow-nudge group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent-text"
                >
                  <span className="link-slide">Visit site</span> <ArrowUpRightIcon />
                </a>
              )}
            </div>
          </div>
          <div className="hidden min-w-[260px] flex-[0_1_400px] lg:block">
            <Demo project={project} />
          </div>
        </div>
        </div>
        </div>
      )}
    </div>
  );
}

export function ProjectList({ projects }: { projects: ProjectRow[] }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  // The ⌘K menu opens a project by name before scrolling to it.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const repo = (e as CustomEvent<string>).detail;
      setOpen((prev) => new Set(prev).add(repo));
    };
    window.addEventListener(OPEN_PROJECT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PROJECT_EVENT, onOpen);
  }, []);

  const toggle = (repo: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(repo)) next.delete(repo);
      else next.add(repo);
      return next;
    });

  return (
    <section id="components" aria-labelledby="components-title" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 pt-14 sm:px-10 sm:pt-[88px]">
      <SectionHeading id="components-title" title="Components">
        <ul aria-label="Status legend" className="flex flex-wrap gap-4 font-mono text-xs text-muted">
          <li className="inline-flex items-center gap-1.5">
            <StatusDot status="active" /> Active · commit in last 30d
          </li>
          <li className="inline-flex items-center gap-1.5">
            <StatusDot status="stable" /> Stable
          </li>
          <li className="inline-flex items-center gap-1.5">
            <StatusDot status="archived" /> Archived
          </li>
        </ul>
      </SectionHeading>
      {projects.length === 0 ? (
        <p className="py-6 text-sm text-muted">Projects couldn’t be loaded from GitHub right now.</p>
      ) : (
        projects.map((p) => <Row key={p.repo} project={p} open={open.has(p.repo)} onToggle={() => toggle(p.repo)} />)
      )}
    </section>
  );
}
