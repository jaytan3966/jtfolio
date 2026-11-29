import { Card, SectionTitle } from "./ui";

export type Integration = {
  name: string;
  state: "connected" | "partial" | "missing";
  label: string;
  detail: string;
};

const TONE = {
  connected: "text-ok-text",
  partial: "text-warn-text",
  missing: "text-faint",
};

/** Read-only status of the services the site depends on, from server env vars. */
export function IntegrationsPanel({ integrations }: { integrations: Integration[] }) {
  return (
    <div className="flex flex-col gap-6">
      <SectionTitle title="Integrations" subtitle="Services the site uses. Set these as environment variables in Vercel." />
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
          </Card>
        ))}
      </div>
    </div>
  );
}
