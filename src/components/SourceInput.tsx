"use client";

import { readJson } from "@/lib/http";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ClipboardPaste, FileUp, Link2, Loader2, Pencil, RotateCcw } from "lucide-react";

type Props = {
  step: number;
  title: string;
  hint: string;
  value: string;
  onChange: (text: string) => void;
  minLength: number;
  pastePlaceholder: string;
  /** Show a "paste a job link" box (for the job description card). */
  allowLink?: boolean;
};

// One input card: upload a PDF (the main path) or paste text (the fallback).
export function SourceInput({ step, title, hint, value, onChange, minLength, pastePlaceholder, allowLink = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [mode, setMode] = useState<"upload" | "paste">("upload");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [link, setLink] = useState("");

  const length = value.trim().length;
  const ready = length >= minLength;

  // Once the card has what it needs, an earlier error (e.g. a refused link) no longer applies.
  useEffect(() => {
    if (ready) setError(null);
  }, [ready]);

  async function upload(file: File) {
    setError(null);
    if (file.type && file.type !== "application/pdf") {
      setError("Please upload a PDF file.");
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.text);
      setFileName(file.name);
      setMode("upload");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function importLink(e: React.FormEvent) {
    e.preventDefault();
    if (!link.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/jd-from-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: link.trim() }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error || "We couldn't read that link");
      onChange(data.text);
      setFileName([data.title, data.company].filter(Boolean).join(" · ") || "Job description");
      setLink("");
      setMode("upload");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't read that link");
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    onChange("");
    setFileName(null);
    setMode("upload");
    setError(null);
  }

  return (
    <div className={`flex flex-col rounded-2xl border bg-surface p-5 transition ${ready ? "border-good/40" : "border-border"}`}>
      <div className="flex items-start gap-3">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm ${
          ready ? "border-good bg-good text-background" : "border-border text-muted"
        }`}>
          {ready ? "✓" : step}
        </span>
        <div>
          <h3 className="font-medium tracking-[-0.01em]">{title}</h3>
          <p className="text-xs text-muted">{hint}</p>
        </div>
      </div>

      <div className="mt-4 flex-1">
        {mode === "paste" ? (
          <textarea
            autoFocus
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={pastePlaceholder}
            rows={9}
            className="h-full min-h-48 w-full resize-y rounded-xl border border-border bg-surface-2 p-3 text-sm leading-6 focus:border-accent"
          />
        ) : ready ? (
          <div className="flex h-full min-h-48 flex-col justify-between rounded-xl border border-good/30 bg-good-soft p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 shrink-0 text-good" size={22} />
              <div className="min-w-0">
                <p className="truncate font-medium">{fileName ?? "Text added"}</p>
                <p className="mt-0.5 text-xs text-muted">{length.toLocaleString()} characters read · ready</p>
              </div>
            </div>
            <div className="mt-3 rounded-lg bg-background/40 px-3 py-2.5">
              <p className="line-clamp-3 text-xs leading-5 text-muted">{value.replace(/\s+/g, " ").trim().slice(0, 300)}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setMode("paste")} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-accent">
                <Pencil size={13} /> Review text
              </button>
              <button onClick={clear} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-accent">
                <RotateCcw size={13} /> Replace
              </button>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col gap-3">
          {allowLink && (
            <form onSubmit={importLink} className="rounded-xl border border-border bg-surface-2 p-3">
              <label htmlFor={`link-${step}`} className="flex items-center gap-1.5 text-xs font-semibold">
                <Link2 size={13} className="text-accent" /> Paste the job link
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id={`link-${step}`}
                  type="url"
                  inputMode="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://jobs.lever.co/…"
                  className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-accent"
                />
                <button type="submit" disabled={busy || !link.trim()} className="shrink-0 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-fg hover:brightness-110 disabled:opacity-50">
                  {busy ? <Loader2 size={15} className="animate-spin" /> : "Fetch"}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-4 text-muted">
                Works with Greenhouse, Lever, Ashby and most careers pages. <span className="text-warn">LinkedIn links don&apos;t work:</span> copy the description and paste it instead.
              </p>
            </form>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) upload(f);
            }}
            disabled={busy}
            className={`group flex h-full min-h-48 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
              dragging ? "border-accent bg-accent-soft" : "border-border bg-surface-2 hover:border-accent/70 hover:bg-accent-soft"
            }`}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent transition group-hover:scale-105">
              {busy ? <Loader2 className="animate-spin" size={22} /> : <FileUp size={22} />}
            </span>
            <span className="text-sm font-semibold">{busy ? "Reading your PDF…" : "Upload PDF"}</span>
            <span className="text-xs text-muted">Drop it here or click to browse · up to 5 MB</span>
          </button>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p role="alert" className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-xs text-danger">{error}</p>}

      <div className="mt-3 flex min-h-5 items-center justify-between text-xs">
        {mode === "paste" ? (
          <>
            <span className={ready ? "text-good" : "text-muted"}>
              {ready ? "Looks good" : `${Math.max(0, minLength - length)} more characters needed`}
            </span>
            <button onClick={() => setMode("upload")} className="font-semibold text-accent hover:underline">
              {ready ? "Done" : "Upload a PDF instead"}
            </button>
          </>
        ) : (
          !ready && (
            <button onClick={() => setMode("paste")} className="inline-flex items-center gap-1.5 font-medium text-muted hover:text-foreground">
              <ClipboardPaste size={13} /> No PDF? Paste the text instead
            </button>
          )
        )}
      </div>
    </div>
  );
}
