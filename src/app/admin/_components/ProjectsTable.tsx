"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Project } from "@/lib/content";
import { STATUS_LABEL } from "@/app/components/site/StatusDot";
import { Button, SectionTitle, Switch, api, inputClass } from "./ui";

type RowState = "idle" | "saving" | "saved" | "error";

/**
 * One row per GitHub repo. Every control saves on change (or on blur for the
 * text fields), so there's no separate publish step here.
 */
export function ProjectsTable({ projects, lastCommit }: { projects: Project[]; lastCommit: Record<string, string> }) {
  const router = useRouter();
  const [rowState, setRowState] = useState<Record<string, { state: RowState; message?: string }>>({});
  const [names, setNames] = useState<Record<string, string>>({});

  async function patch(repo: string, fields: Record<string, unknown>) {
    setRowState((s) => ({ ...s, [repo]: { state: "saving" } }));
    try {
      await api("PUT", `/api/admin/projects/${encodeURIComponent(repo)}`, fields);
      setRowState((s) => ({ ...s, [repo]: { state: "saved" } }));
      router.refresh();
    } catch (err) {
      setRowState((s) => ({ ...s, [repo]: { state: "error", message: err instanceof Error ? err.message : "Save failed" } }));
    }
  }

  async function reset(repo: string) {
    if (!window.confirm(`Reset ${repo} to exactly what GitHub has?`)) return;
    setRowState((s) => ({ ...s, [repo]: { state: "saving" } }));
    try {
      await api("DELETE", `/api/admin/projects/${encodeURIComponent(repo)}`);
      setNames((n) => {
        const next = { ...n };
        delete next[repo];
        return next;
      });
      setRowState((s) => ({ ...s, [repo]: { state: "saved" } }));
      router.refresh();
    } catch (err) {
      setRowState((s) => ({ ...s, [repo]: { state: "error", message: err instanceof Error ? err.message : "Reset failed" } }));
    }
  }

  const shown = projects.filter((p) => p.show).length;

  return (
    <div className="flex flex-col gap-6">
      <SectionTitle
        title="Projects"
        subtitle={`Pulled from GitHub. ${shown} of ${projects.length} shown. Changes save as you make them.`}
      />
      <div className="overflow-x-auto rounded-xl border border-rule bg-card">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead>
            <tr className="text-left font-mono text-xs uppercase tracking-[0.04em] text-faint">
              {["On site", "Repository", "Display name", "Status", "Pin", "Last commit", ""].map((h) => (
                <th key={h} scope="col" className="border-b border-rule px-4 py-3 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const rs = rowState[p.repo];
              const hasOverride = !p.show || p.pinned || p.statusOverridden || p.name !== p.repo || !!p.liveUrl;
              const name = names[p.repo] ?? (p.name === p.repo ? "" : p.name);
              return (
                <tr key={p.repo} className={p.show ? "" : "opacity-55"}>
                  <td className="border-b border-rule px-4 py-2">
                    <Switch checked={p.show} onChange={(v) => patch(p.repo, { show: v })} label={`Show ${p.repo} on the site`} />
                  </td>
                  <td className="border-b border-rule px-4 py-2 font-mono text-[13px] text-muted">{p.repo}</td>
                  <td className="border-b border-rule px-4 py-2">
                    <input
                      aria-label={`Display name for ${p.repo}`}
                      value={name}
                      placeholder={p.repo}
                      onChange={(e) => setNames((n) => ({ ...n, [p.repo]: e.target.value }))}
                      onBlur={() => {
                        const next = name.trim();
                        const currentOverride = p.name === p.repo ? "" : p.name;
                        if (next !== currentOverride) patch(p.repo, { displayName: next || null });
                      }}
                      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                      className={`${inputClass} h-9 min-w-[160px] text-sm`}
                    />
                  </td>
                  <td className="border-b border-rule px-4 py-2">
                    <select
                      aria-label={`Status for ${p.repo}`}
                      value={p.statusOverridden ? p.status : "auto"}
                      onChange={(e) => patch(p.repo, { status: e.target.value })}
                      className="h-9 rounded-md border border-rule bg-bg px-2 text-sm text-ink"
                    >
                      <option value="auto">Auto ({STATUS_LABEL[p.autoStatus].toLowerCase()})</option>
                      <option value="active">Active</option>
                      <option value="stable">Stable</option>
                      <option value="archived">Archived</option>
                    </select>
                  </td>
                  <td className="border-b border-rule px-4 py-2">
                    <button
                      type="button"
                      aria-pressed={p.pinned}
                      aria-label={`Pin ${p.repo} to the top`}
                      onClick={() => patch(p.repo, { pinned: !p.pinned })}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:bg-chip ${p.pinned ? "text-warn-text" : "text-faint hover:text-ink"}`}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill={p.pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
                        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
                      </svg>
                    </button>
                  </td>
                  <td className="whitespace-nowrap border-b border-rule px-4 py-2 font-mono text-xs text-faint">{lastCommit[p.repo]}</td>
                  <td className="whitespace-nowrap border-b border-rule px-4 py-2 text-right">
                    <span role="status" className={`mr-2 font-mono text-xs ${rs?.state === "error" ? "text-danger" : "text-faint"}`}>
                      {rs?.state === "saving" ? "saving…" : rs?.state === "saved" ? "saved" : rs?.state === "error" ? rs.message : ""}
                    </span>
                    {hasOverride && (
                      <Button variant="ghost" className="h-8 px-2 text-xs" onClick={() => reset(p.repo)}>
                        Reset
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
