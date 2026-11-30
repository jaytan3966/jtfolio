"use client";
import { useEffect, useRef, useState } from "react";
import { THEME_LABELS, type Theme, useTheme } from "@/app/context/themecontext";
import { ChevronIcon, ThemeIcon } from "./icons";
import { usePresence } from "./usePresence";

const GROUPS: { label: string; themes: Theme[] }[] = [
  { label: "Mode", themes: ["dark", "light"] },
  { label: "Company", themes: ["stripe", "visa", "unwrap"] },
];
const ORDER = GROUPS.flatMap((g) => g.themes);

/**
 * Theme picker: the trigger shows the current theme's icon; the menu shows
 * icon tiles only (names are in tooltips and for screen readers).
 */
export function ThemeMenu({ align = "right", compact = false }: { align?: "left" | "right"; compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const presence = usePresence(open, 120);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Partial<Record<Theme, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (!open) return;
    // Focus the current theme so arrow keys start from it.
    requestAnimationFrame(() => itemRefs.current[theme]?.focus());
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
    // Only re-run when the menu opens or closes, not when the theme changes inside it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const move = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const current = ORDER.findIndex((t) => itemRefs.current[t] === document.activeElement);
    const next = ORDER[(current + step + ORDER.length) % ORDER.length];
    itemRefs.current[next]?.focus();
  };

  // The menu stays open so you can flip through modes; Escape or a click outside closes it.
  const pick = (t: Theme) => setTheme(t);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${THEME_LABELS[theme]}. Change theme`}
        title={`Theme: ${THEME_LABELS[theme]}`}
        className={`group inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-rule bg-card pl-1.5 text-faint transition-colors hover:border-rule-strong hover:text-ink ${
          compact ? "pr-1.5" : "pr-2"
        }`}
      >
        {/* All five are rendered; CSS shows the active one, so the first paint is right
            even before React knows the saved theme. */}
        {ORDER.map((t) => (
          <span key={t} className={`theme-icon theme-icon-${t}`}>
            <ThemeIcon theme={t} size={30} />
          </span>
        ))}
        {!compact && (
          <ChevronIcon
            className={`nudge h-3.5 w-3.5 transition-[rotate,translate] duration-200 ${open ? "rotate-180" : "group-hover:translate-y-px"}`}
          />
        )}
      </button>

      {presence.mounted && (
        <div
          role="menu"
          aria-label="Theme"
          onKeyDown={move}
          className={`absolute top-[52px] z-50 flex flex-col gap-2.5 rounded-[14px] border border-rule-strong bg-card p-3 shadow-card ${
            align === "right" ? "right-0" : "left-0"
          } ${presence.closing ? "pop-out pointer-events-none" : "pop-in"}`}
        >
          {GROUPS.map((g, gi) => (
            <div key={g.label} className="flex flex-col gap-2.5">
              {gi > 0 && <div aria-hidden="true" className="h-px bg-rule" />}
              <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-faint">{g.label}</div>
              <div className="flex gap-1.5">
                {g.themes.map((t) => (
                  <button
                    key={t}
                    ref={(el) => {
                      itemRefs.current[t] = el;
                    }}
                    type="button"
                    role="menuitemradio"
                    aria-checked={t === theme}
                    aria-label={`${THEME_LABELS[t]} theme`}
                    title={THEME_LABELS[t]}
                    onClick={() => pick(t)}
                    className={`relative inline-flex h-[52px] w-[52px] items-center justify-center rounded-xl outline-none transition-[opacity,transform] duration-150 hover:opacity-100 hover:bg-chip focus-visible:bg-chip ${
                      t === theme ? "opacity-100" : "opacity-60"
                    }`}
                  >
                    <ThemeIcon theme={t} size={38} />
                    {t === theme && (
                      <span aria-hidden="true" className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-accent-text" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
