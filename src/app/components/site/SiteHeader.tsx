"use client";
import { useEffect, useState } from "react";
import { SECTIONS, SITE } from "@/config/site";
import { useTheme } from "@/app/context/themecontext";
import { CommandPalette, PaletteData, scrollToId } from "./CommandPalette";
import { MoonIcon, SearchIcon, SunIcon } from "./icons";

function useActiveSection(): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const visible = new Map<string, boolean>();
    const atBottom = () =>
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const update = () => {
      // The last sections are short and side by side, so they may never reach
      // the reading band; at the bottom of the page the last one wins.
      if (atBottom()) return setActive(SECTIONS[SECTIONS.length - 1].id);
      // Otherwise the first section (in page order) inside the band wins.
      setActive(SECTIONS.find((s) => visible.get(s.id))?.id ?? null);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        update();
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);
  return active;
}

export function SiteHeader({ palette }: { palette: PaletteData }) {
  const { isDarkMode, toggleTheme } = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcut, setShortcut] = useState("⌘K");
  const active = useActiveSection();

  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.userAgent)) setShortcut("Ctrl K");
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToId(id);
  };

  return (
    <div className="sticky top-0 z-40 border-b border-rule bg-head-bg shadow-head backdrop-blur-md">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between gap-5 px-4 py-3 sm:px-10 sm:py-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap font-mono text-[13px] text-ink"
        >
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-[2px] bg-ok-bar" />
          <span className="hidden sm:inline">{SITE.domainLabel}</span>
          <span className="sm:hidden">{SITE.shortLabel}</span>
        </a>

        <nav aria-label="Sections" className="hidden items-center gap-0.5 lg:flex">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              onClick={go(s.id)}
              aria-current={active === s.id ? "location" : undefined}
              className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 text-sm transition-colors ${
                active === s.id ? "bg-accent-soft font-medium text-accent-text" : "text-muted hover:text-ink"
              }`}
            >
              {s.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Jump to a section, project or action"
            aria-keyshortcuts="Meta+K Control+K"
            className="inline-flex h-11 w-11 items-center justify-center gap-2.5 rounded-lg border border-rule bg-card text-sm text-muted transition-colors hover:text-ink sm:w-auto sm:pl-3 sm:pr-2.5"
          >
            <SearchIcon className="h-4 w-4 flex-none" />
            <span className="hidden sm:inline">Jump to…</span>
            <kbd className="ml-3.5 hidden rounded border border-rule-strong px-1.5 py-0.5 font-mono text-[11px] text-faint sm:inline">
              {shortcut}
            </kbd>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDarkMode ? "Switch to light theme" : "Switch to dark theme"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rule text-muted transition-colors hover:text-ink"
          >
            {/* Icons switch with CSS so the first paint is already right. */}
            <MoonIcon className="h-[17px] w-[17px] dark:hidden" />
            <SunIcon className="hidden h-[17px] w-[17px] dark:block" />
          </button>
          <a
            href="#contact"
            onClick={go("contact")}
            className="hidden h-11 items-center rounded-lg bg-ink px-4 text-sm font-medium text-on-ink md:inline-flex"
          >
            Contact
          </a>
        </div>
      </header>

      <nav aria-label="Sections" className="flex gap-1.5 overflow-x-auto px-4 pb-2.5 [scrollbar-width:none] lg:hidden">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={go(s.id)}
            aria-current={active === s.id ? "location" : undefined}
            className={`inline-flex min-h-9 flex-none items-center whitespace-nowrap rounded-full border px-3 text-[13px] ${
              active === s.id
                ? "border-rule-strong bg-accent-soft text-accent-text"
                : "border-rule text-muted"
            }`}
          >
            {s.label}
          </a>
        ))}
      </nav>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} data={palette} />
    </div>
  );
}
