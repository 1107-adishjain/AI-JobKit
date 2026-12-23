import { CalendarClock, FileCheck2, FileDown, Gauge, Mail, MessageSquareReply, UserPlus } from "lucide-react";
import { PACKS } from "@/lib/plans";

const OUTPUTS = [
  { icon: Gauge, title: "Match score", body: "A 0-100 fit score with the skills you have and the ones you're missing. Know if it's worth applying." },
  { icon: Mail, title: "Cold email", body: "A short, specific email to the hiring manager with a clear ask for a call." },
  { icon: UserPlus, title: "LinkedIn note", body: "A connection note under 300 characters, ready to paste." },
  { icon: MessageSquareReply, title: "Two follow-ups", body: "Polite day-3 and day-7 follow-ups, so no application goes quiet." },
  { icon: FileCheck2, title: "Tailored resume bullets", body: "Your experience rewritten for this job. Each bullet shows the resume line it came from." },
  { icon: CalendarClock, title: "Application tracker", body: "Every kit is saved. See what you sent and when each follow-up is due." },
];

const PRO = {
  title: "Tailored resume + cover letter PDFs",
  body: "Pro: your resume rewritten for each job, same facts with the right ones first, plus a formatted cover letter. Download, attach, apply.",
};

const STEPS = [
  { n: "1", title: "Upload", body: "Your resume PDF and the job post. Your resume is remembered for next time." },
  { n: "2", title: "Generate", body: "About 15 seconds later you have your score and every message." },
  { n: "3", title: "Send and track", body: "Copy, send, mark it sent. We tell you when to follow up." },
];

export function LandingSections() {
  return (
    <div className="mt-24 space-y-24">
      <section aria-labelledby="outputs-title">
        <p className="text-center text-xs font-semibold uppercase tracking-wider text-accent">Every kit includes</p>
        <h2 id="outputs-title" className="mt-2 text-center font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          Everything one application needs
        </h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OUTPUTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-border bg-surface p-5 transition hover:border-accent/50">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent"><Icon size={20} /></span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">{body}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col items-start gap-4 rounded-2xl border border-accent/50 bg-accent-soft p-6 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg"><FileDown size={22} /></span>
          <div className="flex-1">
            <h3 className="font-semibold">{PRO.title} <span className="ml-1 rounded-full bg-accent px-2 py-0.5 align-middle text-[11px] font-bold text-accent-fg">PRO</span></h3>
            <p className="mt-1 text-sm leading-6 text-muted">{PRO.body}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="how-title">
        <p className="text-center text-xs font-semibold uppercase tracking-wider text-accent">How it works</p>
        <h2 id="how-title" className="mt-2 text-center font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          Three steps, under a minute
        </h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-border bg-surface p-6">
              <span className="font-display text-5xl font-bold text-accent/80">{s.n}</span>
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="pricing-title">
        <p className="text-center text-xs font-semibold uppercase tracking-wider text-accent">Pricing</p>
        <h2 id="pricing-title" className="mt-2 text-center font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          Start free. Pay only when it works for you.
        </h2>
        <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <p className="text-sm font-medium text-muted">Free</p>
            <p className="mt-1 font-display text-4xl font-bold">₹0</p>
            <p className="mt-2 text-sm text-muted">3 kits with score, emails, notes and bullets. No card.</p>
          </div>
          {Object.values(PACKS).map((p) => (
            <div key={p.id} className={`rounded-2xl border p-6 ${p.id === "pro" ? "border-accent bg-accent-soft" : "border-border bg-surface"}`}>
              <p className="text-sm font-medium text-muted">{p.name}</p>
              <p className="mt-1 font-display text-4xl font-bold">{p.label}</p>
              <p className="mt-2 text-sm text-muted">{p.credits} kits · ₹{(p.amount / 100 / p.credits).toFixed(1)} each, plus resume and cover letter PDFs for every job. One-time.</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border pt-8 text-center text-xs text-muted">
        JobKit writes only from what&apos;s on your resume. Uploaded files are read once and never stored; the text is saved with your kit so you can download PDFs later.
      </footer>
    </div>
  );
}
