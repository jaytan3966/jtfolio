"use client";
import { useEffect, useState } from "react";
import { useTheme } from "@/app/context/themecontext";
import { MoonIcon, SunIcon, ArrowUpRightIcon } from "@/app/components/site/icons";
import { logoutAction } from "../actions";

export type AdminSection = "hero" | "experience" | "projects" | "courses" | "resume" | "integrations";

const SECTIONS: { id: AdminSection; label: string }[] = [
  { id: "hero", label: "Hero" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "courses", label: "Courses" },
  { id: "resume", label: "Résumé" },
  { id: "integrations", label: "Integrations" },
];

export function AdminShell({
  counts,
  panels,
}: {
  counts: Partial<Record<AdminSection, string>>;
  panels: Record<AdminSection, React.ReactNode>;
}) {
  const { isDarkMode, toggleTheme } = useTheme();
  const [section, setSection] = useState<AdminSection>("experience");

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
      <aside className="flex w-full flex-col gap-5 border-b border-rule px-3.5 py-5 md:w-[232px] md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2 px-2">
          <span className="flex items-center gap-2.5 font-mono text-[13px]">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[2px] bg-ok-bar" />
            jt / admin
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDarkMode ? "Switch to light theme" : "Switch to dark theme"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:text-ink"
          >
            <MoonIcon className="h-4 w-4 dark:hidden" />
            <SunIcon className="hidden h-4 w-4 dark:block" />
          </button>
        </div>
        <nav aria-label="Admin sections" className="flex gap-0.5 overflow-x-auto md:flex-col">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`flex min-h-10 flex-none items-center justify-between gap-3 rounded-lg px-2.5 text-left text-sm ${
                section === s.id ? "bg-chip font-medium text-ink" : "text-muted hover:text-ink"
              }`}
            >
              <span>{s.label}</span>
              {counts[s.id] && <span className="font-mono text-xs text-faint">{counts[s.id]}</span>}
            </button>
          ))}
        </nav>
        <div className="flex gap-0.5 border-t border-rule pt-3 md:mt-auto md:flex-col md:pt-4">
          <a
            href="/"
            target="_blank"
            className="flex min-h-10 items-center justify-between rounded-lg px-2.5 text-sm text-muted hover:text-ink"
          >
            View site <ArrowUpRightIcon />
          </a>
          <form action={logoutAction}>
            <button type="submit" className="flex min-h-10 w-full items-center rounded-lg px-2.5 text-left text-sm text-muted hover:text-ink">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-[999_1_560px] px-4 pb-12 pt-5 sm:px-10 sm:pt-7">
        {/* Every panel stays mounted so switching sections never drops unsaved edits. */}
        {SECTIONS.map((s) => (
          <div key={s.id} hidden={s.id !== section}>
            {panels[s.id]}
          </div>
        ))}
      </main>
    </div>
  );
}
