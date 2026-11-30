"use client";
import { useEffect, useState } from "react";
import { ThemeMenu } from "@/app/components/site/ThemeMenu";
import { logoutAction } from "../actions";
import {
  CoursesIcon,
  ExperienceIcon,
  HeroIcon,
  IntegrationsIcon,
  ProjectsIcon,
  ResumeNavIcon,
  SidebarIcon,
  SignOutIcon,
  ViewSiteIcon,
} from "./icons";

export type AdminSection = "hero" | "experience" | "projects" | "courses" | "resume" | "integrations";

const SECTIONS: { id: AdminSection; label: string; Icon: (p: { className?: string }) => React.ReactNode }[] = [
  { id: "hero", label: "Hero", Icon: HeroIcon },
  { id: "experience", label: "Experience", Icon: ExperienceIcon },
  { id: "projects", label: "Projects", Icon: ProjectsIcon },
  { id: "courses", label: "Courses", Icon: CoursesIcon },
  { id: "resume", label: "Résumé", Icon: ResumeNavIcon },
  { id: "integrations", label: "Integrations", Icon: IntegrationsIcon },
];

const STORAGE_KEY = "admin-sidebar";
const EASE = "ease-[cubic-bezier(.22,1,.36,1)]";

/** Collapsed state, remembered per browser. It only applies on desktop widths. */
function useSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(false);
  // Width transitions are off until the saved state is applied, so a reload doesn't animate.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "collapsed");
    } catch {}
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => {
      mq.removeEventListener("change", sync);
      cancelAnimationFrame(frame);
    };
  }, []);
  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(STORAGE_KEY, c ? "expanded" : "collapsed");
      } catch {}
      return !c;
    });
  return { collapsed: collapsed && desktop, toggle, ready };
}

/** Icon + label for a sidebar row. Collapsed, the label folds away and shows as a tooltip on hover. */
function RowContent({
  Icon,
  label,
  trailing,
  collapsed,
}: {
  Icon: (p: { className?: string }) => React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
  collapsed: boolean;
}) {
  return (
    <>
      <Icon />
      <span
        className={`flex min-w-0 items-center justify-between gap-3 overflow-hidden whitespace-nowrap pl-3 transition-opacity duration-200 md:w-0 md:flex-1 ${
          collapsed ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="truncate">{label}</span>
        {trailing}
      </span>
      {collapsed && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs font-medium text-on-ink opacity-0 shadow-card transition-[opacity,translate] duration-150 ${EASE} group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100`}
        >
          {label}
        </span>
      )}
    </>
  );
}

const ROW = `group relative flex h-10 flex-none items-center rounded-lg px-[13px] text-left text-sm transition-colors duration-200 ${EASE}`;
const IDLE = "text-muted hover:bg-chip/50 hover:text-ink";

export function AdminShell({
  counts,
  panels,
}: {
  counts: Partial<Record<AdminSection, string>>;
  panels: Record<AdminSection, React.ReactNode>;
}) {
  const [section, setSection] = useState<AdminSection>("experience");
  const sidebar = useSidebar();
  const c = sidebar.collapsed;

  // Keep the open section in the URL hash so a refresh stays put.
  useEffect(() => {
    const sync = () => {
      const fromHash = window.location.hash.slice(1) as AdminSection;
      if (SECTIONS.some((s) => s.id === fromHash)) setSection(fromHash);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const pick = (id: AdminSection) => {
    setSection(id);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="flex min-h-screen flex-wrap text-ink">
      {/* On desktop the sidebar stays pinned at full height; only the main pane scrolls with the page. */}
      <aside
        className={`flex w-full flex-col gap-5 border-b border-rule px-3 py-5 md:sticky md:top-0 md:z-30 md:h-dvh md:self-start md:border-b-0 md:border-r ${
          c ? "md:w-[68px]" : "md:w-[232px]"
        } ${sidebar.ready ? `md:transition-[width] md:duration-300 ${EASE}` : ""}`}
      >
        <div className="flex flex-wrap items-center gap-y-3">
          <span className="flex h-11 min-w-0 flex-1 items-center font-mono text-[13px]">
            <span className="flex w-11 flex-none justify-center">
              <span aria-hidden="true" className="h-3 w-3 rounded-[3px] bg-ok-bar" />
            </span>
            <span
              className={`overflow-hidden whitespace-nowrap transition-opacity duration-200 ${c ? "w-0 opacity-0" : "opacity-100"}`}
            >
              jt / admin
            </span>
          </span>
          <ThemeMenu align={c ? "left" : "right"} compact={c} />
        </div>

        <nav
          aria-label="Admin sections"
          className={`flex gap-0.5 overflow-x-auto md:min-h-0 md:flex-1 md:flex-col md:overflow-x-visible ${
            c ? "md:overflow-visible" : "md:overflow-y-auto"
          }`}
        >
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`${ROW} ${section === s.id ? "bg-chip font-medium text-ink" : IDLE}`}
            >
              <RowContent
                Icon={s.Icon}
                label={s.label}
                collapsed={c}
                trailing={counts[s.id] && <span className="font-mono text-xs font-normal text-faint">{counts[s.id]}</span>}
              />
            </button>
          ))}
        </nav>

        <div className="flex gap-0.5 border-t border-rule pt-3 md:flex-col md:pt-4">
          <a href="/" target="_blank" className={`${ROW} ${IDLE}`}>
            <RowContent Icon={ViewSiteIcon} label="View site" collapsed={c} />
          </a>
          <form action={logoutAction} className="contents">
            <button type="submit" className={`${ROW} ${IDLE}`}>
              <RowContent Icon={SignOutIcon} label="Sign out" collapsed={c} />
            </button>
          </form>
          <button
            type="button"
            onClick={sidebar.toggle}
            aria-expanded={!c}
            className={`${ROW} ${IDLE} hidden md:flex`}
          >
            <RowContent Icon={SidebarIcon} label={c ? "Expand sidebar" : "Collapse sidebar"} collapsed={c} />
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-[999_1_560px] px-4 pb-12 pt-5 sm:px-10 sm:pt-7">
        {/* Every panel stays mounted so switching sections never drops unsaved edits. */}
        {SECTIONS.map((s) => (
          // fade-rise replays each time a panel is un-hidden, so switching sections eases in.
          <div key={s.id} hidden={s.id !== section} className="fade-rise">
            {panels[s.id]}
          </div>
        ))}
      </main>
    </div>
  );
}
