"use client";
import { useEffect, useState } from "react";
import { SECTIONS, SITE } from "@/config/site";
import { CommandPalette, PaletteData, scrollToId } from "./CommandPalette";
import { SearchIcon } from "./icons";
import { ThemeMenu } from "./ThemeMenu";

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

/**
 * Floating-nav state: flush with the page at the very top, a floating pill once
 * you scroll. Scrolling down slides it away; any real scroll up brings it back.
 */
function useFloatingNav(pinned: boolean) {
  const [atTop, setAtTop] = useState(true);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setAtTop(y < 24);
      const dy = y - last;
      // Ignore small jitters (trackpads, momentum) so it doesn't flicker.
      if (Math.abs(dy) > 6) {
        setHidden(dy > 0 && y > 140);
        last = y;
      }
      if (y < 24) setHidden(false);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return { pill: !atTop, hidden: hidden && !pinned, reveal: () => setHidden(false) };
}

export function SiteHeader({ palette }: { palette: PaletteData }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcut, setShortcut] = useState("⌘K");
  const active = useActiveSection();
  const nav = useFloatingNav(paletteOpen);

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
    <>
      {/* The bar is fixed, so this keeps its place in the page. */}
      <div aria-hidden="true" className="h-[128px] sm:h-[136px] lg:h-[90px]" />
      {/* Only translate and opacity animate (no layout changes), so it stays smooth. */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-3 transition-[translate,opacity] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)] sm:px-6 ${
          nav.hidden ? "-translate-y-[calc(100%+4px)] opacity-0" : ""
        }`}
      >
        <div
          // Tabbing into a hidden bar brings it back.
          onFocusCapture={nav.reveal}
          className="pointer-events-auto relative w-full max-w-[1200px]"
        >
          {/* The pill's surface fades in once you scroll; the bar itself never changes size. */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 rounded-2xl border border-rule-strong bg-head-bg shadow-card backdrop-blur-md transition-opacity duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)] ${
              nav.pill ? "opacity-100" : "opacity-0"
            }`}
          />
      <header className="relative mx-auto flex items-center justify-between gap-5 py-3 pl-4 pr-2 sm:py-4">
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
                active === s.id ? "bg-accent-soft font-medium text-accent-text" : "text-muted hover:bg-chip hover:text-ink"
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
            className="inline-flex h-11 w-11 cursor-text items-center justify-center gap-2.5 rounded-lg border border-rule bg-card text-sm text-muted transition-colors hover:border-rule-strong hover:text-ink sm:w-auto sm:pl-3 sm:pr-2.5"
          >
            <SearchIcon className="h-4 w-4 flex-none" />
            <span className="hidden sm:inline">Jump to…</span>
            <kbd className="ml-3.5 hidden rounded border border-rule-strong px-1.5 py-0.5 font-mono text-[11px] text-faint sm:inline">
              {shortcut}
            </kbd>
          </button>
          <ThemeMenu />
          <a
            href="#contact"
            onClick={go("contact")}
            className="hover-lift hidden h-11 items-center rounded-lg bg-ink px-4 text-sm font-medium text-on-ink md:inline-flex"
          >
            Contact
          </a>
        </div>
      </header>

      <nav
        aria-label="Sections"
        className="relative flex gap-1.5 overflow-x-auto px-3 pb-2.5 [scrollbar-width:none] lg:hidden"
      >
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={go(s.id)}
            aria-current={active === s.id ? "location" : undefined}
            className={`inline-flex min-h-9 flex-none items-center whitespace-nowrap rounded-full border px-3 text-[13px] ${
              active === s.id
                ? "border-rule-strong bg-accent-soft text-accent-text"
                : "border-rule text-muted hover:border-rule-strong hover:text-ink"
            }`}
          >
            {s.label}
          </a>
        ))}
      </nav>
        </div>
      </div>

      {/* Outside the moving bar: a transformed parent would break its fixed overlay. */}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} data={palette} />
    </>
  );
}
