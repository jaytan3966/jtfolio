"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { SITE, SOCIALS } from "@/config/site";
import type { ProjectStatus } from "@/lib/content";
import { THEMES, THEME_LABELS, useTheme } from "@/app/context/themecontext";
import { SearchIcon } from "./icons";
import { StatusDot } from "./StatusDot";
import { usePresence } from "./usePresence";

export type PaletteData = {
  sections: { id: string; label: string }[];
  projects: { repo: string; name: string; status: ProjectStatus }[];
  experiences: { name: string; company: string; version: string }[];
};

type Item = {
  key: string;
  label: string;
  hint: string;
  status?: ProjectStatus;
  run: () => void;
};

export const OPEN_PROJECT_EVENT = "jt:open-project";

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  // Move focus for keyboard and screen reader users without a second jump.
  el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

export function CommandPalette({
  open,
  onClose,
  data,
}: {
  open: boolean;
  onClose: () => void;
  data: PaletteData;
}) {
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  // Stays mounted briefly after closing so the fade-out can play.
  const presence = usePresence(open, 120);

  // Runs after the menu closes so scrolling isn't fighting the scroll lock.
  const after = (fn: () => void) => {
    onClose();
    window.setTimeout(fn, 30);
  };

  const groups = useMemo(() => {
    const all: { label: string; items: Item[] }[] = [
      {
        label: "Jump to",
        items: data.sections.map((s) => ({
          key: `s:${s.id}`,
          label: s.label,
          hint: "section",
          run: () => after(() => scrollToId(s.id)),
        })),
      },
      {
        label: "Projects",
        items: data.projects.map((p) => ({
          key: `p:${p.repo}`,
          label: p.name,
          hint: p.status,
          status: p.status,
          run: () =>
            after(() => {
              window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: p.repo }));
              scrollToId(`proj-${p.repo}`);
            }),
        })),
      },
      {
        label: "Experience",
        items: data.experiences.map((e) => ({
          key: `e:${e.name}`,
          label: e.company,
          hint: e.version,
          run: () => after(() => scrollToId(`exp-${e.name}`)),
        })),
      },
      {
        label: "Actions",
        items: [
          {
            key: "a:resume",
            label: "Open résumé (PDF)",
            hint: "pdf",
            run: () => after(() => window.open(SITE.resumeHref, "_blank", "noopener")),
          },
          ...THEMES.filter((t) => t !== theme).map((t) => ({
            key: `t:${t}`,
            label: `Theme: ${THEME_LABELS[t]}`,
            hint: "theme",
            run: () => after(() => setTheme(t)),
          })),
          ...SOCIALS.map((s) => ({
            key: `a:${s.key}`,
            label: `Open ${s.label}`,
            hint: "↗",
            run: () => after(() => window.open(s.href, "_blank", "noopener")),
          })),
        ],
      },
    ];
    const q = query.trim().toLowerCase();
    return all
      .map((g) => ({
        ...g,
        items: q
          ? g.items.filter((i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q))
          : g.items,
      }))
      .filter((g) => g.items.length > 0);
    // `after` only closes over onClose, which is stable for a given open state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, query, theme, setTheme]);

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  if (!presence.mounted) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      flat[active]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  let index = -1;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[72px] sm:px-4 sm:pt-[120px]">
      <button
        type="button"
        aria-label="Close jump menu"
        tabIndex={-1}
        onClick={onClose}
        className={`absolute inset-0 cursor-default bg-scrim ${presence.closing ? "fade-out" : "fade-in"}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jump to"
        className={`relative w-full max-w-[620px] overflow-hidden rounded-[14px] border border-rule-strong bg-card shadow-[0_24px_64px_rgba(0,0,0,0.35)] ${
          presence.closing ? "pop-out pointer-events-none" : "pop-in"
        }`}
      >
        <div className="flex items-center gap-2.5 border-b border-rule px-4 text-faint">
          <SearchIcon className="h-[17px] w-[17px] flex-none" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={flat.length ? `${listId}-${active}` : undefined}
            aria-label="Search sections, projects and actions"
            placeholder="Jump to a section, project or action"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
          />
          <kbd className="flex-none rounded border border-rule-strong px-1.5 py-0.5 font-mono text-[11px] text-faint">
            esc
          </kbd>
        </div>
        <div id={listId} role="listbox" aria-label="Results" className="max-h-[400px] overflow-y-auto px-2 pb-2 pt-1">
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label}>
              <div className="px-2.5 pb-1.5 pt-3 font-mono text-[11px] uppercase tracking-[0.06em] text-faint">
                {g.label}
              </div>
              {g.items.map((item) => {
                index += 1;
                const i = index;
                const selected = i === active;
                return (
                  <div
                    key={item.key}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={selected}
                    onMouseMove={() => !selected && setActive(i)}
                    onClick={item.run}
                    className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 text-[15px] ${
                      selected ? "bg-accent-soft" : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {item.status && <StatusDot status={item.status} />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="flex-none font-mono text-xs text-faint">{item.hint}</span>
                  </div>
                );
              })}
            </div>
          ))}
          {flat.length === 0 && (
            <div className="px-2.5 py-6 text-sm text-muted">No matches for “{query}”.</div>
          )}
        </div>
        <div className="flex gap-4 border-t border-rule px-4 py-2.5 font-mono text-xs text-faint">
          <span>↑↓ move</span>
          <span>↵ open</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
}
