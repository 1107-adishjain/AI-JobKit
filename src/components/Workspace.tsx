"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { Kit } from "@/lib/kit";
import { SAMPLE_JD, SAMPLE_KIT, SAMPLE_RESUME } from "@/lib/sample";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { KitResult } from "./KitResult";
import { Paywall } from "./Paywall";

const RESUME_KEY = "jobkit.resume";
const DRAFT_JD_KEY = "jobkit.draftJd";

export function Workspace({ signedIn, initialCredits }: { signedIn: boolean; initialCredits: number | null }) {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [kit, setKit] = useState<Kit | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [kitId, setKitId] = useState<string | null>(null);
  const [credits, setCredits] = useState(initialCredits);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [sent, setSent] = useState(false);

  // The resume is saved in the browser, so next time the user only pastes the job post.
  useEffect(() => {
    try {
      setResume(localStorage.getItem(RESUME_KEY) ?? "");
      const draft = localStorage.getItem(DRAFT_JD_KEY);
      if (draft) {
        setJd(draft);
        localStorage.removeItem(DRAFT_JD_KEY);
      }
    } catch {
      // Storage can be blocked. The form still works.
    }
  }, []);

  function showExample() {
    setResume(SAMPLE_RESUME);
    setJd(SAMPLE_JD);
    setKit(SAMPLE_KIT);
    setIsSample(true);
    setKitId(null);
    setError(null);
  }

  async function signIn() {
    try {
      localStorage.setItem(RESUME_KEY, resume);
      localStorage.setItem(DRAFT_JD_KEY, jd);
    } catch {}
    await createBrowserSupabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function generate() {
    if (!signedIn) return signIn();
    setLoading(true);
    setError(null);
    setSent(false);
    try {
      localStorage.setItem(RESUME_KEY, resume);
    } catch {}

    try {
      const res = await fetch("/api/kit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDescription: jd }),
      });
      const data = await res.json();
      if (res.status === 402) {
        setCredits(0);
        setShowPaywall(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setKit(data.kit);
      setKitId(data.kitId);
      setIsSample(false);
      setCredits(data.credits);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function markSent() {
    if (!kitId) return;
    const { error } = await createBrowserSupabase()
      .from("kits")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", kitId);
    if (!error) setSent(true);
  }

  const ready = resume.trim().length >= 200 && jd.trim().length >= 100;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium">1. The job post</span>
          <textarea
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            placeholder="Paste the full job description…"
            rows={11}
            className="mt-1.5 w-full resize-y rounded-xl border border-border bg-surface p-3 text-sm leading-6"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">2. Your resume <span className="font-normal text-muted">(saved for next time)</span></span>
          <textarea
            value={resume}
            onChange={(e) => setResume(e.target.value)}
            placeholder="Paste your resume as text…"
            rows={11}
            className="mt-1.5 w-full resize-y rounded-xl border border-border bg-surface p-3 text-sm leading-6"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={generate}
          disabled={loading || (signedIn && !ready)}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {loading ? "Writing your kit…" : signedIn ? "Generate my kit" : "Sign in with Google to generate"}
        </button>
        <button onClick={showExample} className="text-sm font-medium text-accent hover:underline">
          See an example first
        </button>
        {signedIn && credits !== null && (
          <span className="ml-auto text-sm text-muted">
            {credits} {credits === 1 ? "kit" : "kits"} left
            {credits === 0 && (
              <button onClick={() => setShowPaywall(true)} className="ml-2 font-medium text-accent hover:underline">Get more</button>
            )}
          </span>
        )}
      </div>

      {signedIn && !ready && (resume || jd) && (
        <p className="text-xs text-muted">Paste the full job post and your full resume to continue.</p>
      )}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {kit && (
        <KitResult
          kit={kit}
          footer={
            isSample ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">This is an example. Your first 3 kits are free.</p>
                <button onClick={signedIn ? () => { setKit(null); setResume(""); setJd(""); } : signIn} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
                  {signedIn ? "Try with my own resume" : "Sign in and make mine"}
                </button>
              </div>
            ) : kitId ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">Sent it? Track it, and we&apos;ll remind you when to follow up.</p>
                <button onClick={markSent} disabled={sent} className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-background disabled:opacity-60">
                  {sent ? "Added to tracker ✓" : "Mark as sent"}
                </button>
              </div>
            ) : null
          }
        />
      )}

      {showPaywall && <Paywall onClose={() => setShowPaywall(false)} />}
    </div>
  );
}
