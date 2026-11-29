"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Hero } from "@/lib/content";
import { Button, Card, Field, SaveStatus, SectionTitle, api, inputClass, textareaClass, useSave } from "./ui";

type Draft = { hook: string; facts: string; offHours: string };

const fromHero = (h: Hero): Draft => ({ hook: h.hook ?? "", facts: h.facts ?? "", offHours: h.offHours ?? "" });

export function HeroEditor({ hero }: { hero: Hero }) {
  const router = useRouter();
  const [saved, setSaved] = useState<Draft>(() => fromHero(hero));
  const [draft, setDraft] = useState<Draft>(saved);
  const save = useSave();
  const photo = useSave();
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  async function publish() {
    const ok = await save.run(() => api("PUT", "/api/admin/hero", draft));
    if (ok) {
      setSaved(draft);
      router.refresh();
    }
  }

  async function uploadPhoto(file: File) {
    const form = new FormData();
    form.set("entityType", "profile");
    form.set("file", file);
    if (await photo.run(() => api("POST", "/api/admin/upload", form))) router.refresh();
  }

  async function removePhoto() {
    if (!window.confirm("Remove your profile photo from the site?")) return;
    if (await photo.run(() => api("PUT", "/api/admin/hero", { photoKey: null }))) router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionTitle title="Hero" subtitle="The first thing visitors read.">
        <SaveStatus dirty={dirty} state={save.state} />
        <Button onClick={() => setDraft(saved)} disabled={!dirty || save.state.kind === "saving"}>
          Discard
        </Button>
        <Button variant="primary" onClick={publish} disabled={!dirty || save.state.kind === "saving"}>
          Publish changes
        </Button>
      </SectionTitle>

      <Card className="flex max-w-[760px] flex-col gap-5">
        <div className="flex flex-wrap items-center gap-4 border-b border-rule pb-5">
          {hero.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero.photoUrl} alt="Current profile photo" className="h-[72px] w-[72px] rounded-full border border-rule-strong object-cover" />
          ) : (
            <div aria-hidden="true" className="flex h-[72px] w-[72px] items-center justify-center rounded-full border border-dashed border-rule-strong font-mono text-[11px] text-faint">
              no photo
            </div>
          )}
          <div className="min-w-0 flex-[1_1_220px]">
            <div className="text-[15px] font-medium">Profile photo</div>
            <div className="mt-0.5 text-[13px] leading-normal text-muted">
              Square JPG, PNG or WebP, at least 400px. Saved to S3 and shown next to your name.
            </div>
            {photo.state.kind === "error" && <div className="mt-1 text-[13px] text-danger">{photo.state.message}</div>}
          </div>
          <div className="flex gap-1.5">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="Choose a profile photo"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadPhoto(f);
                e.target.value = "";
              }}
            />
            <Button onClick={() => fileRef.current?.click()} disabled={photo.state.kind === "saving"}>
              {photo.state.kind === "saving" ? "Uploading…" : hero.photoUrl ? "Replace" : "Upload"}
            </Button>
            {hero.photoUrl && (
              <Button variant="danger" onClick={removePhoto} disabled={photo.state.kind === "saving"}>
                Remove
              </Button>
            )}
          </div>
        </div>

        <Field label="Hook line" hint={`${draft.hook.length} chars`}>
          <textarea rows={2} value={draft.hook} onChange={set("hook")} className={textareaClass} placeholder="Currently: …" />
        </Field>
        <Field label="Facts line" hint="separate with “ · ”">
          <input value={draft.facts} onChange={set("facts")} className={`${inputClass} font-mono text-sm`} placeholder="CS @ UCSB ’28 · …" />
        </Field>
        <Field label="Off-hours" hint="shown under Education">
          <textarea rows={2} value={draft.offHours} onChange={set("offHours")} className={textareaClass} />
        </Field>

        {!saved.hook && hero.paragraphs.length > 0 && (
          <details className="rounded-lg border border-rule bg-bg p-4 text-sm text-muted">
            <summary className="cursor-pointer font-medium text-ink">
              Old intro paragraphs (the site shows the first one until you set a hook)
            </summary>
            <div className="mt-3 flex flex-col gap-3">
              {hero.paragraphs.map((p, i) => (
                <p key={i} className="leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
          </details>
        )}
      </Card>
    </div>
  );
}
