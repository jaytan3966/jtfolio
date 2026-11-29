"use client";
import { useRouter } from "next/navigation";
import { Button, Card, SectionTitle, api, useSave } from "./ui";

export type Integration = {
  name: string;
  state: "connected" | "partial" | "missing";
  label: string;
  detail: string;
  action?: { kind: "link"; href: string; label: string } | { kind: "spotify-disconnect" };
};

const TONE = {
  connected: "text-ok-text",
  partial: "text-warn-text",
  missing: "text-faint",
};

function Disconnect() {
  const router = useRouter();
  const save = useSave();
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="danger"
        className="px-1"
        disabled={save.state.kind === "saving"}
        onClick={async () => {
          if (!window.confirm("Disconnect Spotify? Now playing will stop updating.")) return;
          if (await save.run(() => api("DELETE", "/api/admin/spotify"))) router.refresh();
        }}
      >
        Disconnect
      </Button>
      {save.state.kind === "error" && <span className="text-[13px] text-danger">{save.state.message}</span>}
    </div>
  );
}

/** Status of the services the site depends on, read from server env vars and DynamoDB. */
export function IntegrationsPanel({ integrations, notice }: { integrations: Integration[]; notice?: string | null }) {
  return (
    <div className="flex flex-col gap-6">
      <SectionTitle title="Integrations" subtitle="Services the site uses. Keys live in Vercel environment variables." />
      {notice && <p role="status" className="max-w-[760px] rounded-lg border border-rule bg-card px-4 py-3 text-sm">{notice}</p>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4">
        {integrations.map((i) => (
          <Card key={i.name} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-base font-semibold">{i.name}</span>
              <span className={`inline-flex items-center gap-1.5 font-mono text-xs ${TONE[i.state]}`}>
                <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-current" />
                {i.label}
              </span>
            </div>
            <p className="text-sm leading-normal text-muted">{i.detail}</p>
            {i.action?.kind === "link" && (
              <a
                href={i.action.href}
                className="inline-flex h-10 items-center self-start rounded-lg border border-rule-strong px-3.5 text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(.22,1,.36,1)] hover:bg-chip"
              >
                {i.action.label}
              </a>
            )}
            {i.action?.kind === "spotify-disconnect" && <Disconnect />}
          </Card>
        ))}
      </div>
    </div>
  );
}
