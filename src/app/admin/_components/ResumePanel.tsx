"use client";
import { useRef, useState } from "react";
import { SITE } from "@/config/site";
import { ArrowUpRightIcon, ResumeIcon } from "@/app/components/site/icons";
import { Button, Card, SectionTitle, api, useSave } from "./ui";

export function ResumePanel({ hasUpload }: { hasUpload: boolean }) {
  const upload = useSave();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploaded, setUploaded] = useState(hasUpload);

  async function send(file: File) {
    if (file.type !== "application/pdf") {
      return upload.run(() => Promise.reject(new Error("That isn’t a PDF")));
    }
    const form = new FormData();
    form.set("file", file);
    if (await upload.run(() => api("POST", "/api/admin/resume", form))) setUploaded(true);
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
    </div>
  );
}
