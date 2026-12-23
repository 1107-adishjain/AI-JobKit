import { ArrowRight, BellRing, FileDown } from "lucide-react";
import { PricingTable } from "./PricingTable";

const KIT = [
  { title: "Match score", body: "A 0-100 fit score, the skills you have and the ones you're missing. Know if it's worth applying before you write a word." },
  { title: "Cold email", body: "To the hiring manager, with three proof points matched to what the job asks for, and a clear ask for a call." },
  { title: "LinkedIn note + referral ask", body: "A connection note under 300 characters, and a message asking an engineer at the company to refer you." },
  { title: "Two follow-ups", body: "Day-3 and day-7 emails, each adding something new. We email you when one is due." },
  { title: "Tailored bullets + \u201cWhy us?\u201d", body: "Your experience rewritten for this job, each bullet showing the resume line it came from, plus the form answer." },
  { title: "Cover letter", body: "Four paragraphs that prove two of the job's key requirements with your actual work." },
];

const STEPS = [
  { title: "Add your resume and the job", body: "Upload your resume PDF. Paste the job link (Greenhouse, Lever, Ashby, careers pages) or the description." },
  { title: "Get your kit", body: "About 15 seconds later: your score and every message, written from your real experience." },
  { title: "Send, track, follow up", body: "Copy, send, mark it sent. We email you when a follow-up is due, with the message ready." },
];

export function LandingSections({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="mt-28 space-y-28">
      <section aria-labelledby="kit-title" className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="label">What you get</p>
          <h2 id="kit-title" className="display mt-3 text-4xl sm:text-5xl">Everything one application needs.</h2>
          <p className="mt-4 text-[15px] leading-7 text-muted">
            One kit per job. Nothing is made up: if your resume doesn&apos;t show a skill, we list it as missing instead of claiming it.
          </p>
        </div>
        <ol className="lg:col-span-8">
          {KIT.map((k, i) => (
            <li key={k.title} className="group grid grid-cols-[3rem_1fr] gap-4 border-t border-border py-5 last:border-b">
              <span className="font-mono text-sm text-muted transition-colors group-hover:text-accent">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-[17px] font-medium tracking-[-0.01em]">{k.title}</h3>
                <p className="mt-1 text-[15px] leading-7 text-muted">{k.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-accent/40 bg-accent-soft p-8 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="label flex items-center gap-2 text-accent"><FileDown size={13} /> Pro</p>
            <h2 className="display mt-3 text-3xl sm:text-4xl">Apply with a resume made for each job.</h2>
            <p className="mt-3 max-w-[60ch] text-[15px] leading-7 text-muted">
              Any pack unlocks two PDFs for every kit: your resume rewritten for that job (same facts, the right ones first)
              and a formatted cover letter. Download, attach, apply.
            </p>
          </div>
          <a href="#pricing" className="group flex items-center gap-3 self-start rounded-full bg-accent py-2.5 pl-6 pr-2.5 text-[15px] font-medium text-accent-fg hover:brightness-110">
            See packs
            <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-fg text-accent transition-transform group-hover:translate-x-0.5"><ArrowRight size={16} /></span>
          </a>
        </div>
      </section>

      <section aria-labelledby="how-title">
        <p className="label">How it works</p>
        <h2 id="how-title" className="display mt-3 text-4xl sm:text-5xl">Three steps. Under a minute.</h2>
        <div className="relative mt-12">
          <div aria-hidden className="absolute left-5 right-5 top-5 hidden h-px bg-gradient-to-r from-accent via-accent/40 to-border md:block" />
          <ol className="relative grid gap-10 md:grid-cols-3 md:gap-6">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="relative z-10 grid h-10 w-10 place-items-center rounded-full border border-accent bg-background font-mono text-sm font-semibold text-accent">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-[17px] font-medium tracking-[-0.01em]">{s.title}</h3>
                <p className="mt-1.5 max-w-[34ch] text-[15px] leading-7 text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-10 flex items-center gap-2.5 rounded-xl border border-border px-4 py-3 text-sm text-muted">
          <BellRing size={16} className="shrink-0 text-accent" />
          Marked an application as sent? We&apos;ll email you on day 3 and day 7 with the follow-up ready, and one click to update its status.
        </p>
      </section>

      <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-20">
        <p className="label">Pricing</p>
        <h2 id="pricing-title" className="display mt-3 text-4xl sm:text-5xl">Start free. Pay once when it works for you.</h2>
        <div className="mt-10">
          <PricingTable signedIn={signedIn} />
        </div>
      </section>

      <footer className="flex flex-col gap-2 border-t border-border pt-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono">JobKit</span>
        <span>Uploaded files are read once and never stored. The text is saved with your kit so you can download PDFs later.</span>
      </footer>
    </div>
  );
}
