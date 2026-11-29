"use client";
import { useState } from "react";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

const field =
  "h-11 w-full rounded-lg border border-rule-strong bg-card px-3 text-[15px] text-ink outline-none transition-colors focus:border-ink";

export function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      form.reset();
      setStatus({ kind: "sent" });
    } catch {
      setStatus({ kind: "error", message: "That didn’t send. Try again, or reach me on LinkedIn." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3.5">
      <div className="flex flex-wrap gap-3.5">
        <label className="flex flex-[1_1_200px] flex-col gap-1.5 font-mono text-xs text-muted">
          Name
          <input name="name" type="text" required autoComplete="name" className={field} />
        </label>
        <label className="flex flex-[1_1_200px] flex-col gap-1.5 font-mono text-xs text-muted">
          Email
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 font-mono text-xs text-muted">
        <span>
          Company <span className="text-faint">(optional)</span>
        </span>
        <input name="company" type="text" autoComplete="organization" className={field} />
      </label>
      <label className="flex flex-col gap-1.5 font-mono text-xs text-muted">
        Message
        <textarea
          name="message"
          required
          rows={4}
          className="w-full resize-y rounded-lg border border-rule-strong bg-card px-3 py-2.5 text-[15px] leading-normal text-ink outline-none transition-colors focus:border-ink"
        />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="hover-lift h-11 rounded-lg bg-ink px-5 text-sm font-medium text-on-ink disabled:pointer-events-none disabled:opacity-50"
        >
          {status.kind === "sending" ? "Sending…" : "Send"}
        </button>
        <p role="status" className="text-sm">
          {status.kind === "sent" && <span className="text-ok-text">Sent. I’ll get back to you.</span>}
          {status.kind === "error" && <span className="text-danger">{status.message}</span>}
        </p>
      </div>
    </form>
  );
}
