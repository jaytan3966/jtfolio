"use client";
import { useState } from "react";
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
