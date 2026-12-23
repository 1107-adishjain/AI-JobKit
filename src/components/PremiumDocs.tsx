"use client";

import { readJson } from "@/lib/http";
import { useState } from "react";
import { Download, FileText, Loader2, Lock, Sparkles } from "lucide-react";
import { Paywall } from "./Paywall";

const RESUME_KEY = "jobkit.resume";

type Props = {
  kitId: string | null; // null for the example kit
  isPro: boolean;
  hasTailoredResume: boolean;
  onSignIn?: () => void;
};

// The paid part of every kit, shown right under the score so it's the first
// thing a user sees: their resume and cover letter as ready-to-send PDFs.
export function PremiumDocs({ kitId, isPro, hasTailoredResume, onSignIn }: Props) {
  const [ready, setReady] = useState(hasTailoredResume);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);

  async function createResume() {
    if (!kitId) return;
    setBusy(true);
    setError(null);
    let resume = "";
    try {
      resume = localStorage.getItem(RESUME_KEY) ?? "";
    } catch {}
    try {
      const res = await fetch(`/api/kit/${kitId}/tailored-resume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume }),
      });
      const data = await readJson(res);
      if (res.status === 403) {
        setShowPaywall(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setReady(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const locked = !isPro || !kitId;
  const files = [
    { label: "Tailored resume", href: kitId ? `/api/kit/${kitId}/pdf/resume` : "#" },
    { label: "Cover letter", href: kitId ? `/api/kit/${kitId}/pdf/cover-letter` : "#" },
  ];

  return (
    <div className="mt-8 rounded-2xl border border-border p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <p className="label flex items-center gap-2">
            {locked ? <Lock size={12} /> : <FileText size={12} />} Documents
            {locked && <span className="rounded border border-accent/50 px-1.5 py-px text-[10px] font-semibold tracking-normal text-accent">PRO</span>}
          </p>
          <h3 className="mt-2 text-lg font-semibold tracking-[-0.01em]">Resume and cover letter for this job, as PDFs</h3>
          <p className="mt-1 text-sm leading-6 text-muted">Same facts as your resume, the most relevant ones first. Attach both and apply.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!kitId ? (
            <button onClick={onSignIn} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-fg hover:brightness-110">
              Make my kit to unlock
            </button>
          ) : !isPro ? (
            <button onClick={() => setShowPaywall(true)} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-fg hover:brightness-110">
              Unlock PDFs · from ₹99
            </button>
          ) : !ready ? (
            <button onClick={createResume} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-fg hover:brightness-110 disabled:opacity-60">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              {busy ? "Tailoring your resume…" : "Create my tailored resume"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {files.map((f) =>
          !locked && ready ? (
            <a key={f.label} href={f.href} className="group flex items-center gap-4 rounded-xl border border-border bg-surface p-3 hover:border-foreground">
              <DocThumb />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{f.label}</span>
                <span className="block font-mono text-xs text-muted">PDF · ready to attach</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-background group-hover:opacity-90">
                <Download size={13} /> {f.label === "Tailored resume" ? "Resume PDF" : "Cover letter PDF"}
              </span>
            </a>
          ) : (
            <div key={f.label} className="flex items-center gap-4 rounded-xl border border-dashed border-border p-3 text-muted">
              <DocThumb faded />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{f.label}</span>
                <span className="block font-mono text-xs">{locked ? "With any pack · no subscription" : "Created when you click above"}</span>
              </span>
              {locked && <Lock size={15} />}
            </div>
          ),
        )}
      </div>
      {error && <p role="alert" className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      {showPaywall && <Paywall onClose={() => setShowPaywall(false)} />}
    </div>
  );
}

function DocThumb({ faded = false }: { faded?: boolean }) {
  return (
    <span aria-hidden className={`flex h-14 w-11 shrink-0 flex-col gap-1 rounded-md border border-border bg-background p-1.5 ${faded ? "opacity-50" : ""}`}>
      <span className="h-1 w-6 rounded bg-foreground/60" />
      <span className="h-0.5 w-8 rounded bg-muted/40" />
      <span className="h-0.5 w-7 rounded bg-muted/40" />
      <span className="h-0.5 w-8 rounded bg-muted/40" />
      <span className="h-0.5 w-5 rounded bg-muted/40" />
    </span>
  );
}
