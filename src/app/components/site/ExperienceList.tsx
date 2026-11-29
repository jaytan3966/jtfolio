import type { Experience } from "@/lib/content";
import { dateRange } from "@/lib/format";
import { SectionHeading } from "./SectionHeading";

export function ExperienceList({ experiences }: { experiences: Experience[] }) {
  const n = experiences.length;
  // "latest" goes on the newest role that has actually started.
  const latest = experiences.find((e) => e.start && !e.upcoming)?.name;

  return (
    <section id="experience" aria-labelledby="experience-title" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 pt-14 sm:px-10 sm:pt-[88px]">
      <SectionHeading id="experience-title" title="Experience" />
      {experiences.map((e, i) => {
        const range = dateRange(e);
        return (
          <article
            key={e.name}
            id={`exp-${e.name}`}
            data-brand={e.name.toLowerCase()}
            className="flex scroll-mt-28 flex-wrap gap-x-10 gap-y-2 border-b border-rule py-7"
          >
            <div className="flex-[0_0_160px]">
              <div className="exp-version font-mono text-[28px] font-light leading-none tracking-[-0.03em]">v{n - i}</div>
              {range && <div className="mt-2 font-mono text-xs text-faint">{range}</div>}
            </div>
            <div className="min-w-0 flex-[1_1_520px]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h3 className="text-[19px] font-semibold tracking-[-0.015em]">
                  {e.href ? (
                    <a href={e.href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                      {e.company}
                    </a>
                  ) : (
                    e.company
                  )}
                </h3>
                <span className="text-[15px] text-muted">{e.title}</span>
                {e.name === latest && (
                  <span className="rounded bg-ok-bg px-2 py-0.5 font-mono text-xs font-medium text-ok-text">latest</span>
                )}
                {e.upcoming && (
                  <span className="rounded border border-rule-strong px-2 py-0.5 font-mono text-xs font-medium text-muted">
                    upcoming
                  </span>
                )}
              </div>
              {e.description && (
                <p className="mt-2.5 max-w-[66ch] text-[15px] leading-relaxed text-muted">{e.description}</p>
              )}
              {e.skills.length > 0 && (
                <p className="mt-3 font-mono text-xs leading-relaxed text-faint">{e.skills.join(", ")}</p>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
