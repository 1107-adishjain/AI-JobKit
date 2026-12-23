"use client";

import { readJson } from "@/lib/http";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Loader2, Sparkles } from "lucide-react";
import type { Kit } from "@/lib/kit";
import { SAMPLE_KIT } from "@/lib/sample";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { AuthModal } from "./AuthModal";
import { KitResult } from "./KitResult";
import { Paywall } from "./Paywall";
import { PremiumDocs } from "./PremiumDocs";
import { SourceInput } from "./SourceInput";

const RESUME_KEY = "jobkit.resume";
const JD_KEY = "jobkit.draftJd";
const RESUME_MIN = 200;
const JD_MIN = 100;

const PROGRESS = [
  "Reading the job post…",
  "Matching it against your resume…",
  "Writing your cold email and LinkedIn note…",
  "Checking every claim against your resume…",
];

type Screen = "input" | "example" | "result";

export function Workspace({ signedIn, initialCredits, isPro = false }: { signedIn: boolean; initialCredits: number | null; isPro?: boolean }) {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>("input");
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [kit, setKit] = useState<Kit | null>(null);
  const [kitId, setKitId] = useState<string | null>(null);
  const [credits, setCredits] = useState(initialCredits);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [sent, setSent] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Every screen change brings the workspace (not the hero) into view.
  const showScreen = (next: Screen) => {
    setScreen(next);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  // Keep the resume and job post in the browser, so they survive sign-in and come back next visit.
  useEffect(() => {
    try {
      setResume(localStorage.getItem(RESUME_KEY) ?? "");
      setJd(localStorage.getItem(JD_KEY) ?? "");
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(RESUME_KEY, resume);
      localStorage.setItem(JD_KEY, jd);
    } catch {}
  }, [resume, jd]);

  useEffect(() => setCredits(initialCredits), [initialCredits]);

  // Rotate the progress message while the kit is being written.
  useEffect(() => {
    if (!loading) return;
    setProgress(0);
    const t = setInterval(() => setProgress((p) => Math.min(p + 1, PROGRESS.length - 1)), 3000);
    return () => clearInterval(t);
  }, [loading]);

  const resumeReady = resume.trim().length >= RESUME_MIN;
  const jdReady = jd.trim().length >= JD_MIN;
  const ready = resumeReady && jdReady;

  async function generate() {
    if (!signedIn) {
      setShowAuth(true);
      return;
    }
    if (credits === 0) {
      setShowPaywall(true);
      return;
    }
    setLoading(true);
    setError(null);
    setSent(false);
    try {
      const res = await fetch("/api/kit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDescription: jd }),
      });
      const data = await readJson(res);
      if (res.status === 402) {
        setCredits(0);
        setShowPaywall(true);
        return;
      }
      if (res.status === 401) {
        setShowAuth(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setKit(data.kit);
      setKitId(data.kitId);
      setCredits(data.credits);
      // Start the next kit from a clean form. The resume text is saved with this kit on the server.
      setJd("");
      setResume("");
      showScreen("result");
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

  function backToInput() {
    setError(null);
    showScreen("input");
  }

  if (screen === "example" || screen === "result") {
    const isExample = screen === "example";
    const shown = isExample ? SAMPLE_KIT : kit;
    if (!shown) return null;
    return (
      <div ref={topRef} key="result" className="animate-fade-up scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={backToInput} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-medium hover:border-foreground">
            <ArrowLeft size={16} /> {isExample ? "Back" : "New kit"}
          </button>
          {isExample && (
            <span className="rounded-full bg-warn-soft px-3 py-1 font-mono text-xs text-warn">Example for a sample candidate</span>
          )}
          {!isExample && credits !== null && <span className="font-mono text-xs text-muted">{credits} {credits === 1 ? "kit" : "kits"} left</span>}
        </div>

        <KitResult
          kit={shown}
          extra={<PremiumDocs kitId={isExample ? null : kitId} isPro={isPro} hasTailoredResume={false} onSignIn={backToInput} />}
          footer={
            isExample ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">Like it? Upload your resume and a job post to get yours.</p>
                <button onClick={backToInput} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-fg hover:brightness-110">Make mine</button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">Sent it? Mark it, and we&apos;ll email you when it&apos;s time to follow up.</p>
                <div className="flex gap-2">
                  {sent && <button onClick={() => router.push("/tracker")} className="rounded-full border border-border px-5 py-2 text-sm font-medium hover:border-foreground">Open tracker</button>}
                  <button onClick={markSent} disabled={sent || !kitId} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-fg hover:brightness-110 disabled:opacity-60">
                    {sent ? "Added to tracker ✓" : "Mark as sent"}
                  </button>
                </div>
              </div>
            )
          }
        />
      </div>
    );
  }

  return (
    <div ref={topRef} key="input" className="animate-fade-up scroll-mt-20 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Make your kit</p>
          <h2 className="display mt-2 text-3xl sm:text-4xl">Two inputs. One kit.</h2>
        </div>
        <Stepper current={loading ? 3 : !resumeReady ? 1 : !jdReady ? 2 : 3} done={[resumeReady, jdReady, false]} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <SourceInput
          step={1}
          title="Your resume"
          hint="Upload your latest resume as a PDF"
          value={resume}
          onChange={setResume}
          minLength={RESUME_MIN}
          pastePlaceholder="Paste your full resume…"
        />
        <SourceInput
          step={2}
          title="The job description"
          hint="Paste the job link, or upload / paste the description"
          allowLink
          value={jd}
          onChange={setJd}
          minLength={JD_MIN}
          pastePlaceholder="Paste the full job description…"
        />
      </div>

      <div className="flex flex-col items-stretch gap-3 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="flex items-center gap-2.5 font-medium"><span className={`grid h-8 w-8 place-items-center rounded-full border font-mono text-sm ${ready ? "border-accent bg-accent text-accent-fg" : "border-border text-muted"}`}>3</span> Get your kit</p>
          <p className="mt-1 pl-[2.6rem] text-sm text-muted">
            {loading
              ? PROGRESS[progress]
              : ready
                ? "Match score, cold email, LinkedIn note, referral ask, follow-ups, bullets and cover letter."
                : "Add your resume and the job description to continue."}
          </p>
        </div>
        <button onClick={() => showScreen("example")} disabled={loading} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:border-foreground disabled:opacity-50">
          <Eye size={16} /> See an example
        </button>
        <button
          onClick={generate}
          disabled={loading || !ready}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-accent-fg shadow-[0_8px_28px_-8px_var(--accent)] hover:brightness-110 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted disabled:shadow-none"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {loading ? "Writing…" : signedIn ? "Generate my kit" : "Sign in & generate"}
        </button>
      </div>

      {signedIn && credits !== null && !loading && (
        <p className="text-center font-mono text-xs text-muted">
          {credits} {credits === 1 ? "kit" : "kits"} left
          {credits === 0 && <button onClick={() => setShowPaywall(true)} className="ml-2 font-medium text-accent hover:underline">Get more</button>}
        </p>
      )}
      {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}

      {showAuth && (
        <AuthModal
          reason="Sign in to generate. Your uploads are kept. First 3 kits are free."
          onClose={() => setShowAuth(false)}
          onSignedIn={() => { setShowAuth(false); router.refresh(); }}
        />
      )}
      {showPaywall && <Paywall reason={credits === 0 ? "out_of_kits" : "upgrade"} onClose={() => setShowPaywall(false)} />}
    </div>
  );
}

const STEP_LABELS = ["Resume", "Job", "Kit"];

function Stepper({ current, done }: { current: number; done: boolean[] }) {
  return (
    <ol aria-label="Progress" className="flex items-center gap-2">
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const isDone = done[i];
        const isCurrent = !isDone && current === n;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              aria-current={isCurrent ? "step" : undefined}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-xs ${
                isDone ? "border-good/40 bg-good-soft text-good" : isCurrent ? "border-accent bg-accent-soft text-accent" : "border-border text-muted"
              }`}
            >
              {isDone ? "\u2713" : n} {label}
            </span>
            {n < STEP_LABELS.length && <span aria-hidden className={`h-px w-6 ${isDone ? "bg-good/60" : "bg-border"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
