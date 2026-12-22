"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileText, Loader2, Pencil, Upload, X } from "lucide-react";

type Props = {
  step: number;
  title: string;
  hint: string;
  value: string;
  onChange: (text: string) => void;
  minLength: number;
  pastePlaceholder: string;
};

// One input card: upload a PDF (the main path) or paste text (the fallback).
export function SourceInput({ step, title, hint, value, onChange, minLength, pastePlaceholder }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [mode, setMode] = useState<"upload" | "paste">("upload");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const ready = value.trim().length >= minLength;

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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.text);
      setFileName(file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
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
    <div className="flex flex-col rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-3">
        <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${ready ? "bg-good text-white" : "bg-accent-soft text-accent"}`}>
          {ready ? "✓" : step}
        </span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-xs text-muted">{hint}</p>
        </div>
      </div>

      <div className="mt-4 flex-1">
        {ready && mode === "upload" ? (
          <div className="flex h-full min-h-40 flex-col justify-between rounded-xl border border-good/30 bg-good-soft p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 shrink-0 text-good" size={20} />
              <div className="min-w-0">
                <p className="truncate font-medium">{fileName ?? "Text added"}</p>
                <p className="text-xs text-muted">{value.trim().length.toLocaleString()} characters read</p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => setMode("paste")} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-background">
                <Pencil size={13} /> Review text
              </button>
              <button onClick={clear} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-background">
                <X size={13} /> Replace
              </button>
            </div>
          </div>
        ) : mode === "upload" ? (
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
            className={`flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
              dragging ? "border-accent bg-accent-soft" : "border-border hover:border-accent hover:bg-accent-soft/40"
            }`}
          >
            {busy ? <Loader2 className="animate-spin text-accent" size={26} /> : <Upload className="text-accent" size={26} />}
            <span className="text-sm font-medium">{busy ? "Reading your PDF…" : "Upload PDF"}</span>
            <span className="text-xs text-muted">Drag and drop, or click to choose · max 5 MB</span>
          </button>
        ) : (
          <textarea
            autoFocus
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={pastePlaceholder}
            rows={8}
            className="h-full min-h-40 w-full resize-y rounded-xl border border-border bg-surface p-3 text-sm leading-6"
          />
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

      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}

      <div className="mt-3 text-xs">
        {mode === "upload" ? (
          !ready && (
            <button onClick={() => setMode("paste")} className="inline-flex items-center gap-1 font-medium text-muted hover:text-foreground">
              <FileText size={13} /> No PDF? Paste the text instead
            </button>
          )
        ) : (
          <div className="flex items-center justify-between">
            <span className={ready ? "text-good" : "text-muted"}>
              {ready ? "Looks good" : `${Math.max(0, minLength - value.trim().length)} more characters needed`}
            </span>
            <button onClick={() => setMode("upload")} className="font-medium text-accent hover:underline">
              {ready ? "Done" : "Upload a PDF instead"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
