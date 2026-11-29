"use client";
import { useId, useState } from "react";

/** Chips with an inline input: Enter or comma adds, × or Backspace on empty removes. */
export function TagInput({ label, value, onChange }: { label: string; value: string[]; onChange: (next: string[]) => void }) {
  const [text, setText] = useState("");
  const id = useId();

  const add = (raw: string) => {
    const tag = raw.trim();
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setText("");
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-muted">
        {label}
      </label>
      <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-lg border border-rule-strong bg-bg px-2 py-1.5 focus-within:border-ink">
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-0.5 rounded bg-chip py-0.5 pl-2 pr-0.5 font-mono text-xs text-chip-ink">
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className="inline-flex h-[22px] w-[22px] items-center justify-center rounded text-faint transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:bg-bg hover:text-ink"
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          onChange={(e) => {
            const v = e.target.value;
            if (v.endsWith(",")) add(v.slice(0, -1));
            else setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => text && add(text)}
          placeholder={value.length ? "" : "Add a tag, press Enter"}
          className="h-7 min-w-[120px] flex-1 bg-transparent font-mono text-[13px] text-ink outline-none placeholder:text-faint"
        />
      </div>
    </div>
  );
}
