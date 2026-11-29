import type { ProjectStatus } from "@/lib/content";

const STYLES: Record<ProjectStatus, string> = {
  active: "bg-ok-bar",
  stable: "bg-ink",
  archived: "border-[1.5px] border-faint",
};

export function StatusDot({ status }: { status: ProjectStatus }) {
  return <span aria-hidden="true" className={`inline-block h-2 w-2 flex-none rounded-full ${STYLES[status]}`} />;
}

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  active: "Active",
  stable: "Stable",
  archived: "Archived",
};

export const STATUS_TEXT: Record<ProjectStatus, string> = {
  active: "text-ok-text",
  stable: "text-ink",
  archived: "text-faint",
};
