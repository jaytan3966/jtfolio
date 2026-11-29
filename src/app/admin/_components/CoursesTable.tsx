"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Course } from "@/lib/content";
import { Button, Card, Field, SectionTitle, Switch, api, inputClass } from "./ui";

/**
 * Courses save as you edit (title and rigor on blur). The site lists the
 * highest-rigor published courses first.
 */
export function CoursesTable({ courses, shownOnSite }: { courses: Course[]; shownOnSite: number }) {
  const router = useRouter();
  const [edits, setEdits] = useState<Record<string, { title?: string; rigor?: string }>>({});
  const [status, setStatus] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState({ name: "", title: "", rigor: "" });
  const [addError, setAddError] = useState<string | null>(null);

  async function patch(name: string, fields: Record<string, unknown>) {
    setStatus((s) => ({ ...s, [name]: "saving…" }));
    try {
      await api("PUT", `/api/admin/courses/${encodeURIComponent(name)}`, fields);
      setStatus((s) => ({ ...s, [name]: "saved" }));
      router.refresh();
    } catch (err) {
      setStatus((s) => ({ ...s, [name]: err instanceof Error ? err.message : "Save failed" }));
    }
  }

  async function remove(name: string) {
    if (!window.confirm(`Delete ${name}? This can’t be undone.`)) return;
    try {
      await api("DELETE", `/api/admin/courses/${encodeURIComponent(name)}`);
      router.refresh();
    } catch (err) {
      setStatus((s) => ({ ...s, [name]: err instanceof Error ? err.message : "Delete failed" }));
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    const name = adding.name.trim().replace(/\s+/g, "").toUpperCase();
    const rigor = Number(adding.rigor);
    if (!name) return setAddError("Add a course code, like CMPSC130A");
    if (!Number.isFinite(rigor)) return setAddError("Rigor must be a number");
    try {
      await api("POST", "/api/admin/courses", {
        name,
        courseTitle: adding.title,
        description: "",
        lessons: [],
        href: "",
        rigor,
      });
      setAdding({ name: "", title: "", rigor: "" });
      router.refresh();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Couldn’t add course");
    }
  }

  const published = courses.filter((c) => c.published);
  const onSite = new Set(published.slice(0, shownOnSite).map((c) => c.name));

  return (
    <div className="flex flex-col gap-6">
      <SectionTitle
        title="Courses"
        subtitle={`Shown under Education: the top ${shownOnSite} published courses by rigor. Changes save as you make them.`}
      />
      <ol className="max-w-[880px] overflow-hidden rounded-xl border border-rule bg-card">
        {courses.map((c) => {
          const edit = edits[c.name] ?? {};
          const title = edit.title ?? c.title;
          const rigor = edit.rigor ?? String(c.rigor);
          return (
            <li key={c.name} className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule px-4 py-2.5 last:border-b-0 ${c.published ? "" : "opacity-55"}`}>
              <Switch checked={c.published} onChange={(v) => patch(c.name, { published: v })} label={`Publish ${c.code}`} />
              <span className="w-[96px] flex-none font-mono text-[13px] text-faint">{c.code}</span>
              <input
                aria-label={`Title for ${c.code}`}
                value={title}
                onChange={(e) => setEdits((s) => ({ ...s, [c.name]: { ...edit, title: e.target.value } }))}
                onBlur={() => title !== c.title && patch(c.name, { courseTitle: title })}
                className="h-9 min-w-[200px] flex-1 rounded-lg border border-rule-strong bg-bg px-3 text-sm text-ink outline-none focus:border-ink"
              />
              <label className="flex items-center gap-2 font-mono text-xs text-faint">
                rigor
                <input
                  type="number"
                  aria-label={`Rigor for ${c.code}`}
                  value={rigor}
                  onChange={(e) => setEdits((s) => ({ ...s, [c.name]: { ...edit, rigor: e.target.value } }))}
                  onBlur={() => {
                    const n = Number(rigor);
                    if (Number.isFinite(n) && n !== c.rigor) patch(c.name, { rigor: n });
                  }}
                  className="h-9 w-16 rounded-lg border border-rule-strong bg-bg px-2 text-sm text-ink outline-none focus:border-ink"
                />
              </label>
              <span className={`w-[72px] whitespace-nowrap font-mono text-xs ${onSite.has(c.name) ? "text-ok-text" : "text-faint"}`}>
                {onSite.has(c.name) ? "on site" : c.published ? "not shown" : "hidden"}
              </span>
              <span role="status" className="min-w-[48px] font-mono text-xs text-faint">{status[c.name] ?? ""}</span>
              <Button variant="danger" className="h-8 px-1 text-xs" onClick={() => remove(c.name)}>
                Delete
              </Button>
            </li>
          );
        })}
      </ol>

      <Card className="max-w-[880px]">
        <form onSubmit={add} className="flex flex-wrap items-end gap-3.5">
          <Field label="Course code" className="flex-[0_1_160px]">
            <input value={adding.name} onChange={(e) => setAdding((a) => ({ ...a, name: e.target.value }))} placeholder="CMPSC130B" className={`${inputClass} font-mono text-sm`} />
          </Field>
          <Field label="Title" className="flex-[1_1_240px]">
            <input value={adding.title} onChange={(e) => setAdding((a) => ({ ...a, title: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Rigor" className="flex-[0_0_90px]">
            <input type="number" value={adding.rigor} onChange={(e) => setAdding((a) => ({ ...a, rigor: e.target.value }))} className={inputClass} />
          </Field>
          <Button type="submit" variant="primary">
            Add course
          </Button>
          {addError && <p className="w-full text-[13px] text-danger">{addError}</p>}
        </form>
      </Card>
    </div>
  );
}
