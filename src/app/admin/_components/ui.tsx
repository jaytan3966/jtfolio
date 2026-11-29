"use client";
import { useState } from "react";

/** fetch wrapper for the admin API: JSON in, JSON out, throws with the server's message. */
export async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body instanceof FormData || body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    // An expired session makes the auth middleware redirect to the login page.
    // Following that would turn a failed save into a fake "success".
    redirect: "manual",
  });
  if (res.type === "opaqueredirect" || res.status === 401) {
    throw new Error("You’ve been signed out. Sign in again, then retry.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? `Request failed (${res.status})`);
  return data as T;
}

export const inputClass =
  "h-[42px] w-full rounded-lg border border-rule-strong bg-bg px-3 text-[15px] text-ink outline-none transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:border-faint focus:border-ink disabled:opacity-50";
export const textareaClass =
  "w-full resize-y rounded-lg border border-rule-strong bg-bg px-3 py-2.5 text-[15px] leading-relaxed text-ink outline-none transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:border-faint focus:border-ink";

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-[13px] font-medium text-muted ${className}`}>
      <span className="flex justify-between gap-3">
        <span>{label}</span>
        {hint && <span className="font-mono text-xs font-normal text-faint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  const styles = {
    primary: "hover-lift bg-ink text-on-ink",
    secondary: "border border-rule-strong text-ink hover:bg-chip",
    ghost: "text-muted hover:text-ink",
    danger: "text-danger underline decoration-transparent underline-offset-4 hover:decoration-current",
  }[variant];
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-[color,background-color,border-color,text-decoration-color,opacity] duration-200 ease-[cubic-bezier(.22,1,.36,1)] disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
    />
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-10 flex-none rounded-full transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] disabled:opacity-50 ${
        checked ? "bg-ok-bar" : "bg-rule-strong"
      }`}
    >
      <span
        aria-hidden="true"
        // Slides with translate (no layout work), so it stays smooth.
        className={`absolute left-[3px] top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.25)] transition-[translate] duration-200 ease-[cubic-bezier(.22,1,.36,1)] ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

/** Save state shown next to a section's buttons. */
export type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "saved" } | { kind: "error"; message: string };

export function SaveStatus({ dirty, state }: { dirty: boolean; state: SaveState }) {
  let text = "All changes published";
  let tone = "text-ok-text";
  if (state.kind === "saving") [text, tone] = ["Saving…", "text-faint"];
  else if (state.kind === "error") [text, tone] = [state.message, "text-danger"];
  else if (dirty) [text, tone] = ["Unsaved changes", "text-warn-text"];
  else if (state.kind === "saved") text = "Published just now";
  return (
    <span role="status" className={`inline-flex items-center gap-2 font-mono text-xs transition-colors duration-200 ${tone}`}>
      <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-current" />
      {/* Keyed on the text so each new status fades in instead of swapping. */}
      <span key={text} className="fade-rise">
        {text}
      </span>
    </span>
  );
}

/** Runs an async save and tracks its state; returns true on success. */
export function useSave() {
  const [state, setState] = useState<SaveState>({ kind: "idle" });
  async function run(fn: () => Promise<unknown>): Promise<boolean> {
    setState({ kind: "saving" });
    try {
      await fn();
      setState({ kind: "saved" });
      return true;
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error ? err.message : "Save failed" });
      return false;
    }
  }
  return { state, run, reset: () => setState({ kind: "idle" }) };
}

export function SectionTitle({ title, subtitle, children }: { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-rule pb-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-rule bg-card p-5 shadow-card sm:p-6 ${className}`}>{children}</div>;
}
