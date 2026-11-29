"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Experience } from "@/lib/content";
import { dateRange } from "@/lib/format";
import { ChevronIcon } from "@/app/components/site/icons";
import { TagInput } from "./TagInput";
import { Button, Card, Field, SaveStatus, SectionTitle, Switch, api, inputClass, textareaClass, useSave } from "./ui";

type Draft = {
  company: string;
  title: string;
  href: string;
  start: string;
  end: string;
  current: boolean;
  description: string;
  skills: string[];
  published: boolean;
};

const NEW = "__new__";

const toDraft = (e?: Experience): Draft => ({
  company: e?.company ?? "",
  title: e?.title ?? "",
  href: e?.href ?? "",
  start: e?.start ?? "",
  end: e?.end ?? "",
  current: e?.current ?? false,
  description: e?.description ?? "",
  skills: e?.skills ?? [],
  published: e?.published ?? true,
});

/** DynamoDB key + S3 logo filename for a new role, e.g. "Construction Data Innovations" → "Construction-Data-Innovations". */
const keyFor = (company: string) =>
  company.trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/**
 * Rows glide to their new spot when the list order changes: measure where each row
 * was, let React move it, then animate it from the old spot to the new one.
 */
function useListGlide(keys: string[]) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const last = useRef(new Map<string, number>());
  const signature = keys.join("|");
  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, number>();
    nodes.current.forEach((el, key) => {
      // offsetTop is relative to the list, so page scrolling doesn't skew it.
      const top = el.offsetTop;
      next.set(key, top);
      const prev = last.current.get(key);
      if (!reduce && prev !== undefined && prev !== top) {
        el.animate([{ transform: `translateY(${prev - top}px)` }, { transform: "none" }], {
          duration: 300,
          easing: "cubic-bezier(.22,1,.36,1)",
        });
      }
    });
    last.current = next;
  }, [signature]);
  return (key: string) => (el: HTMLElement | null) => {
    if (el) nodes.current.set(key, el);
    else nodes.current.delete(key);
  };
}

export function ExperienceEditor({ experiences }: { experiences: Experience[] }) {
  const router = useRouter();
  const serverOrder = useMemo(() => experiences.map((e) => e.name), [experiences]);
  const [order, setOrder] = useState<string[]>(serverOrder);
  const [selected, setSelected] = useState<string>(experiences[0]?.name ?? NEW);
  const byName = useMemo(() => new Map(experiences.map((e) => [e.name, e])), [experiences]);
  const current = selected === NEW ? undefined : byName.get(selected);
  const saved = useMemo(() => toDraft(current), [current]);
  const [draft, setDraft] = useState<Draft>(saved);
  const [logoVersion, setLogoVersion] = useState(0);
  const save = useSave();
  const orderSave = useSave();
  const logo = useSave();
  const fileRef = useRef<HTMLInputElement>(null);

  // After a save the server sends fresh data; line local state back up with it.
  // Keyed on content, not identity, so saving the order doesn't wipe an
  // unsaved form (and vice versa).
  const serverOrderKey = serverOrder.join("|");
  const savedKey = `${selected}:${JSON.stringify(saved)}`;
  useEffect(() => setOrder(serverOrder), [serverOrderKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setDraft(saved), [savedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = selected === NEW || JSON.stringify(draft) !== JSON.stringify(saved);
  const orderDirty = order.join("|") !== serverOrder.join("|");
  const hasManualOrder = experiences.some((e) => e.order !== null);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const endBeforeStart = !!draft.start && !!draft.end && !draft.current && draft.end < draft.start;

  function select(name: string) {
    if (name === selected) return;
    if (dirty && !window.confirm("Discard unsaved changes to this role?")) return;
    save.reset();
    setSelected(name);
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  }

  const payload = () => ({
    company: draft.company.trim() || null,
    title: draft.title,
    href: draft.href.trim(),
    start: draft.start || null,
    end: draft.current ? null : draft.end || null,
    current: draft.current,
    description: draft.description,
    skills: draft.skills,
    published: draft.published,
  });

  async function publish() {
    if (selected === NEW) {
      const name = keyFor(draft.company);
      if (!name) return save.run(async () => Promise.reject(new Error("Add a company name first")));
      const ok = await save.run(() => api("POST", "/api/admin/experiences", { name, ...payload() }));
      if (ok) {
        setSelected(name);
        router.refresh();
      }
      return;
    }
    if (await save.run(() => api("PUT", `/api/admin/experiences/${encodeURIComponent(selected)}`, payload()))) {
      router.refresh();
    }
  }

  async function remove() {
    if (selected === NEW) return setSelected(experiences[0]?.name ?? NEW);
    if (!window.confirm(`Delete “${current?.company}”? This can’t be undone.`)) return;
    if (await save.run(() => api("DELETE", `/api/admin/experiences/${encodeURIComponent(selected)}`))) {
      setSelected(experiences.find((e) => e.name !== selected)?.name ?? NEW);
      router.refresh();
    }
  }

  async function saveOrder(names: string[]) {
    if (await orderSave.run(() => api("PUT", "/api/admin/experience-order", { names }))) router.refresh();
  }

  async function uploadLogo(file: File) {
    const form = new FormData();
    form.set("entityType", "experience");
    form.set("name", selected);
    form.set("file", file);
    if (await logo.run(() => api("POST", "/api/admin/upload", form))) setLogoVersion((v) => v + 1);
  }

  const rows = selected === NEW ? [NEW, ...order] : order;
  const glideRef = useListGlide(rows);
  const preview = { ...draft, start: draft.start || null, end: draft.end || null };

  return (
    <div className="flex flex-col gap-6">
      <SectionTitle title="Experience" subtitle="Sorted by start date on the site. Use the arrows to override.">
        <SaveStatus dirty={dirty} state={save.state} />
        <Button onClick={() => (selected === NEW ? remove() : setDraft(saved))} disabled={!dirty || save.state.kind === "saving"}>
          Discard
        </Button>
        <Button variant="primary" onClick={publish} disabled={!dirty || save.state.kind === "saving" || endBeforeStart}>
          Publish changes
        </Button>
      </SectionTitle>

      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[1_1_300px] lg:max-w-[380px]">
          <div className="mb-2 flex items-baseline justify-between font-mono text-xs text-faint">
            <span>Order on site</span>
            <span>top = newest</span>
          </div>
          <ol className="overflow-hidden rounded-[10px] border border-rule bg-card">
            {rows.map((name, i) => {
              const e = name === NEW ? undefined : byName.get(name);
              const listIndex = name === NEW ? -1 : order.indexOf(name);
              const isSel = name === selected;
              return (
                <li
                  key={name}
                  ref={glideRef(name)}
                  className={`relative flex items-stretch border-b border-rule transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] last:border-b-0 ${
                    // Opaque so rows gliding past each other never show through.
                    isSel ? "bg-chip" : "bg-card hover:bg-chip/50"
                  } ${name === NEW ? "fade-rise" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => select(name)}
                    aria-current={isSel ? "true" : undefined}
                    className="flex min-w-0 flex-1 flex-col gap-0.5 px-3.5 py-3 text-left"
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-xs text-faint">{name === NEW ? "new" : `v${order.length - i + (selected === NEW ? 1 : 0)}`}</span>
                      <span className="truncate text-[15px] font-medium">{e?.company ?? (draft.company || "New role")}</span>
                      {e && !e.published && (
                        <span className="rounded bg-bg px-1.5 font-mono text-[11px] text-chip-ink">draft</span>
                      )}
                    </span>
                    <span className="truncate text-[13px] text-muted">{e?.title ?? (draft.title || "—")}</span>
                    <span className={`font-mono text-xs ${e?.start ? "text-faint" : "text-warn-text"}`}>
                      {e ? dateRange(e) ?? "missing dates" : "not saved yet"}
                    </span>
                  </button>
                  {name !== NEW && (
                    <div className="flex flex-col justify-center pr-1.5">
                      <button
                        type="button"
                        aria-label={`Move ${e?.company} up`}
                        disabled={listIndex === 0}
                        onClick={() => move(listIndex, -1)}
                        className="flex h-7 w-8 items-center justify-center rounded text-muted transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:bg-bg hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronIcon className="h-3.5 w-3.5 rotate-180" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${e?.company} down`}
                        disabled={listIndex === order.length - 1}
                        onClick={() => move(listIndex, 1)}
                        className="flex h-7 w-8 items-center justify-center rounded text-muted transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:bg-bg hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {(orderDirty || hasManualOrder || orderSave.state.kind === "error") && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {orderDirty ? (
                <>
                  <Button variant="primary" onClick={() => saveOrder(order)} disabled={orderSave.state.kind === "saving"}>
                    Save order
                  </Button>
                  <Button onClick={() => setOrder(serverOrder)}>Undo</Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => saveOrder([])} disabled={orderSave.state.kind === "saving"}>
                  Go back to date order
                </Button>
              )}
              {orderSave.state.kind === "error" && <span className="text-[13px] text-danger">{orderSave.state.message}</span>}
            </div>
          )}
          <button
            type="button"
            onClick={() => select(NEW)}
            disabled={selected === NEW}
            className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-rule-strong text-sm font-medium text-muted transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:border-faint hover:bg-chip/40 hover:text-ink disabled:opacity-40"
          >
            + Add experience
          </button>
        </div>

        <div className="flex min-w-0 flex-[2_1_440px] flex-col gap-5">
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3.5">
              <Field label="Company" className="flex-[1_1_220px]">
                <input value={draft.company} onChange={(e) => set("company", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Role" className="flex-[1_1_220px]">
                <input value={draft.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
              </Field>
            </div>
            <div className="flex flex-wrap items-end gap-3.5">
              <Field label="Start" className="flex-[1_1_150px]">
                <input
                  type="month"
                  value={draft.start}
                  onChange={(e) => set("start", e.target.value)}
                  className={`${inputClass} ${draft.start ? "" : "border-warn-text"}`}
                />
              </Field>
              <Field label="End" className="flex-[1_1_150px]">
                <input
                  type="month"
                  value={draft.current ? "" : draft.end}
                  disabled={draft.current}
                  onChange={(e) => set("end", e.target.value)}
                  className={`${inputClass} ${endBeforeStart ? "border-danger" : ""}`}
                />
              </Field>
              <label className="inline-flex h-[42px] flex-none cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.current}
                  onChange={(e) => set("current", e.target.checked)}
                  className="h-[18px] w-[18px] accent-[var(--ok-bar)]"
                />
                Current role
              </label>
            </div>
            {!draft.start && <p className="-mt-1.5 text-[13px] text-warn-text">Add a start date so this role sorts correctly and shows its dates.</p>}
            {endBeforeStart && <p className="-mt-1.5 text-[13px] text-danger">The end date is before the start date.</p>}
            <Field label="Link">
              <input type="url" value={draft.href} onChange={(e) => set("href", e.target.value)} placeholder="https://" className={`${inputClass} font-mono text-sm`} />
            </Field>
            <Field label="Summary" hint={`${draft.description.length} chars`}>
              <textarea rows={4} value={draft.description} onChange={(e) => set("description", e.target.value)} className={textareaClass} />
            </Field>
            <TagInput label="Tags" value={draft.skills} onChange={(v) => set("skills", v)} />

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex min-w-0 flex-[1_1_260px] items-center gap-3.5 rounded-[10px] border border-dashed border-rule-strong p-3">
                {current ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`${current.logoUrl}${logoVersion ? `?v=${logoVersion}` : ""}`}
                    alt=""
                    className="h-14 w-14 flex-none rounded-lg bg-placeholder object-contain"
                    onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                  />
                ) : (
                  <div aria-hidden="true" className="h-14 w-14 flex-none rounded-lg bg-placeholder" />
                )}
                <div className="min-w-0 text-[13px] leading-normal text-muted">
                  <div className="font-medium text-ink">Logo</div>
                  {current ? "PNG, JPG or WebP. Saved to S3." : "Publish the role first, then add a logo."}
                  {logo.state.kind === "error" && <div className="text-danger">{logo.state.message}</div>}
                  {logo.state.kind === "saved" && <div className="text-ok-text">Logo updated.</div>}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  aria-label="Choose a logo"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadLogo(f);
                    e.target.value = "";
                  }}
                />
                <Button className="ml-auto flex-none" onClick={() => fileRef.current?.click()} disabled={!current || logo.state.kind === "saving"}>
                  {logo.state.kind === "saving" ? "Uploading…" : "Upload"}
                </Button>
              </div>
              <label className="inline-flex items-center gap-2.5 text-sm">
                <Switch checked={draft.published} onChange={(v) => set("published", v)} label="Published" />
                {draft.published ? "Published" : "Draft (hidden from the site)"}
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-rule pt-3.5">
              <Button variant="danger" className="px-1" onClick={remove}>
                {selected === NEW ? "Cancel new role" : "Delete experience"}
              </Button>
              <span className="truncate font-mono text-xs text-faint">id: {selected === NEW ? keyFor(draft.company) || "—" : selected}</span>
            </div>
          </Card>

          <div>
            <div className="mb-2 font-mono text-xs text-faint">Preview</div>
            <article className="flex flex-wrap gap-x-8 gap-y-2 rounded-xl border border-rule p-5">
              <div className="flex-[0_0_120px] font-mono text-xs text-faint">{dateRange(preview) ?? "no dates"}</div>
              <div className="min-w-0 flex-[1_1_320px]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <h3 className="text-lg font-semibold tracking-[-0.015em]">{draft.company || "Company"}</h3>
                  <span className="text-sm text-muted">{draft.title}</span>
                </div>
                {draft.description && <p className="mt-2 text-sm leading-relaxed text-muted">{draft.description}</p>}
                {draft.skills.length > 0 && <p className="mt-2.5 font-mono text-xs text-faint">{draft.skills.join(", ")}</p>}
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
