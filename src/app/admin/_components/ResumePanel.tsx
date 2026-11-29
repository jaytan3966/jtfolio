"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SITE } from "@/config/site";
import { ArrowUpRightIcon, ResumeIcon } from "@/app/components/site/icons";
import { usePresence } from "@/app/components/site/usePresence";
import { Button, Card, SectionTitle, api, useSave } from "./ui";

const EASE = "ease-[cubic-bezier(.22,1,.36,1)]";

function ExpandIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </svg>
  );
}

/** Full-screen view of the résumé. Escape, the ✕ or a click outside closes it. */
function ResumeOverlay({ open, onClose, src }: { open: boolean; onClose: () => void; src: string }) {
  const presence = usePresence(open, 160);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!presence.mounted) return null;
  // Portaled to <body>: the admin panels animate in with a transform, which would
  // otherwise trap this fixed overlay inside the panel instead of the window.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close résumé preview"
        onClick={onClose}
        className={`absolute inset-0 cursor-default bg-scrim ${presence.closing ? "fade-out" : "fade-in"}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Résumé preview"
        className={`relative flex h-full max-h-[1100px] w-full max-w-[920px] flex-col overflow-hidden rounded-[14px] border border-rule-strong bg-card shadow-[0_24px_64px_rgba(0,0,0,0.35)] ${
          presence.closing ? "pop-out pointer-events-none" : "pop-in"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-rule py-2 pl-4 pr-2">
          <span className="font-mono text-[13px] text-muted">JAYDEN_TAN_RESUME.pdf</span>
          <div className="flex items-center gap-1">
            <a
              href={SITE.resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`arrow-nudge inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] text-muted transition-colors duration-200 ${EASE} hover:bg-chip hover:text-ink`}
            >
              New tab <ArrowUpRightIcon />
            </a>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-lg text-muted transition-colors duration-200 ${EASE} hover:bg-chip hover:text-ink`}
            >
              ×
            </button>
          </div>
        </div>
        <iframe src={`${src}#navpanes=0&view=FitH`} title="Résumé (full size)" className="min-h-0 w-full flex-1 bg-white" />
      </div>
    </div>,
    document.body,
  );
}

export function ResumePanel({ hasUpload }: { hasUpload: boolean }) {
  const upload = useSave();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploaded, setUploaded] = useState(hasUpload);
  const [expanded, setExpanded] = useState(false);
  // Bumped after an upload so the preview reloads the new file.
  const [version, setVersion] = useState(0);
  const previewSrc = `${SITE.resumeHref}?v=${version}`;
  const closePreview = useCallback(() => setExpanded(false), []);

  async function send(file: File) {
    if (file.type !== "application/pdf") {
      return upload.run(() => Promise.reject(new Error("That isn’t a PDF")));
    }
    const form = new FormData();
    form.set("file", file);
    if (await upload.run(() => api("POST", "/api/admin/resume", form))) {
      setUploaded(true);
      setVersion((v) => v + 1);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionTitle title="Résumé" subtitle={`Served at ${SITE.resumeHref} from S3. Uploading replaces it right away.`} />
      <div className="flex max-w-[880px] flex-wrap gap-5">
        <Card className="flex flex-[1_1_320px] items-center gap-4">
          <div className="flex h-[62px] w-12 flex-none items-center justify-center rounded bg-placeholder text-muted">
            <ResumeIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-sm">{uploaded ? "Uploaded résumé (S3)" : "Bundled JAYDEN_TAN_RESUME.pdf"}</div>
            <a href={SITE.resumeHref} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[13px] text-accent-text">
              Open the live file <ArrowUpRightIcon />
            </a>
          </div>
        </Card>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) send(f);
          }}
          className={`flex min-h-[104px] flex-[1_1_320px] flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed p-5 text-center text-sm text-muted ${
            dragging ? "border-ink bg-chip" : "border-rule-strong"
          }`}
        >
          <span>Drop a new PDF here, or</span>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="sr-only"
            aria-label="Choose a résumé PDF"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) send(f);
              e.target.value = "";
            }}
          />
          <Button onClick={() => fileRef.current?.click()} disabled={upload.state.kind === "saving"}>
            {upload.state.kind === "saving" ? "Uploading…" : "Choose a file"}
          </Button>
          <span role="status" className={upload.state.kind === "error" ? "text-danger" : "text-ok-text"}>
            {upload.state.kind === "error" ? upload.state.message : upload.state.kind === "saved" ? "Uploaded. The site now serves the new file." : ""}
          </span>
        </div>
      </div>

      <Card className="flex max-w-[880px] flex-col gap-3.5 p-3.5! sm:p-4!">
        <div className="flex items-center justify-between gap-3 px-1">
          <span className="text-sm font-medium">Preview</span>
          <Button variant="ghost" onClick={() => setExpanded(true)} className="h-9! px-2.5!">
            <ExpandIcon /> Expand
          </Button>
        </div>
        <div
          className={`group relative h-[560px] overflow-hidden rounded-lg border border-rule bg-white transition-[border-color,box-shadow] duration-300 ${EASE} hover:border-rule-strong hover:shadow-card`}
        >
          {/* loading=lazy: the frame doesn't fetch until this tab is actually opened. */}
          <iframe
            key={version}
            src={`${previewSrc}#toolbar=0&navpanes=0&view=FitH`}
            title="Résumé preview"
            loading="lazy"
            tabIndex={-1}
            className="pointer-events-none h-full w-full"
          />
          {/* The whole thumbnail is one big "expand" target sitting over the frame. */}
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand the résumé preview"
            className="absolute inset-0 flex items-end justify-end p-3 outline-none"
          >
            <span
              className={`inline-flex translate-y-1 items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-[13px] font-medium text-on-ink opacity-0 shadow-card transition-[opacity,translate] duration-300 ${EASE} group-hover:translate-y-0 group-hover:opacity-100 group-has-[:focus-visible]:translate-y-0 group-has-[:focus-visible]:opacity-100`}
            >
              <ExpandIcon className="h-3.5 w-3.5" /> Expand
            </span>
          </button>
        </div>
      </Card>

      <ResumeOverlay open={expanded} onClose={closePreview} src={previewSrc} />
    </div>
  );
}
