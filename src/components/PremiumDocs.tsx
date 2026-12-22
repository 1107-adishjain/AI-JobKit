"use client";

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
      const data = await res.json();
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

  return (
    <div className={`mt-5 rounded-2xl border p-5 ${locked ? "border-accent/40 bg-accent-soft" : "border-good/30 bg-good-soft"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            {locked ? <Lock size={13} /> : <Sparkles size={13} />} {locked ? "Pro · ready-to-send documents" : "Your documents"}
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold tracking-tight">Tailored resume + cover letter, as PDFs</h3>
          <p className="mt-1 text-sm text-muted">
            Your resume rewritten for this exact job (same facts, the right ones first) and a formatted cover letter.
            Attach both and apply.
          </p>
        </div>
        <div className="flex gap-2">
          <DocTile label="Resume" locked={locked} />
          <DocTile label="Cover letter" locked={locked} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!kitId ? (
          <button onClick={onSignIn} className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-fg hover:brightness-110">
            Make my kit to unlock
          </button>
        ) : !isPro ? (
          <>
            <button onClick={() => setShowPaywall(true)} className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-fg shadow-[0_6px_24px_-6px_rgba(220,138,82,0.45)] hover:brightness-110">
              Unlock PDFs · from ₹99
            </button>
            <span className="text-xs text-muted">One-time pack, includes more kits. No subscription.</span>
          </>
        ) : !ready ? (
          <button onClick={createResume} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-fg hover:brightness-110 disabled:opacity-60">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
            {busy ? "Tailoring your resume…" : "Create my tailored resume"}
          </button>
        ) : (
          <>
            <a href={`/api/kit/${kitId}/pdf/resume`} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-fg hover:brightness-110">
              <Download size={15} /> Resume PDF
            </a>
            <a href={`/api/kit/${kitId}/pdf/cover-letter`} className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold hover:border-accent">
              <Download size={15} /> Cover letter PDF
            </a>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      {showPaywall && <Paywall onClose={() => setShowPaywall(false)} />}
    </div>
  );
}

function DocTile({ label, locked }: { label: string; locked: boolean }) {
  return (
    <div className="relative flex h-24 w-20 flex-col justify-between rounded-lg border border-border bg-surface p-2 shadow-sm">
      <div className="space-y-1">
        <div className="h-1.5 w-10 rounded bg-foreground/50" />
        <div className="h-1 w-14 rounded bg-muted/40" />
        <div className="h-1 w-12 rounded bg-muted/40" />
        <div className="h-1 w-14 rounded bg-muted/40" />
      </div>
      <p className="flex items-center gap-1 text-[10px] font-medium text-muted">
        <FileText size={10} /> {label}
      </p>
      {locked && (
        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/50 text-accent backdrop-blur-[1px]">
          <Lock size={16} />
        </span>
      )}
    </div>
  );
}
