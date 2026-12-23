"use client";

import { useEffect, useRef } from "react";
import { Check, FileText, Minus } from "lucide-react";

// "What you get": one full screen per part of the kit. Scrolling brings the next
// screen in; its text and preview animate in as it arrives.

const ITEMS = [
  {
    title: "A match score you can trust",
    body: "0 to 100 against the job, with the skills you have and the ones you don't. Missing skills stay missing: we never claim them for you.",
    preview: <ScorePreview />,
  },
  {
    title: "A cold email to the hiring manager",
    body: "Three proof points from your resume, each matched to something the job asks for, and a plain ask for a call.",
    preview: <EmailPreview />,
  },
  {
    title: "A LinkedIn note and a referral ask",
    body: "A connection note that fits LinkedIn's 300 characters, and a message for an engineer at the company asking for a referral.",
    preview: <LinkedInPreview />,
  },
  {
    title: "Follow-ups, with reminders",
    body: "A day-3 and a day-7 email that each add something new. Mark the application as sent and we email you when one is due.",
    preview: <FollowUpPreview />,
  },
  {
    title: "Resume bullets you can verify",
    body: "Your experience rewritten for this job. Each bullet shows the resume line it came from; anything we can't trace is dropped.",
    preview: <BulletPreview />,
  },
  {
    title: "Cover letter and \u201cWhy us?\u201d",
    body: "Four paragraphs that prove two of the job's key requirements, plus the answer for the application form.",
    preview: <CoverPreview />,
  },
  {
    title: "Resume and cover letter PDFs",
    body: "With any pack: your resume reordered for this job and a formatted cover letter, ready to attach.",
    preview: <PdfPreview />,
    pro: true,
  },
];

export function KitShowcase() {
  const pages = useRef<(HTMLDivElement | null)[]>([]);

  // Each page animates in once when it scrolls into view.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("is-in")),
      { threshold: 0.35 },
    );
    pages.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="kit-title">
      <div className="flex min-h-[60svh] flex-col justify-center">
        <p className="label">What you get</p>
        <h2 id="kit-title" className="display mt-4 max-w-[14ch] text-5xl sm:text-7xl">One job post. Seven things ready to send.</h2>
        <p className="mt-6 max-w-[42ch] text-[17px] leading-7 text-muted">Scroll through a real kit, one piece per screen, in the order you&apos;ll use it.</p>
      </div>

      {ITEMS.map((it, i) => (
        <div
          key={it.title}
          ref={(el) => {
            pages.current[i] = el;
          }}
          className="page-in grid min-h-[calc(100svh-4rem)] items-center gap-10 border-t border-border py-16 lg:grid-cols-2 lg:gap-20"
        >
          <div className={`page-text ${i % 2 ? "lg:order-2" : ""}`}>
            <p className="font-mono text-sm text-muted">
              {String(i + 1).padStart(2, "0")} <span className="opacity-50">/ {String(ITEMS.length).padStart(2, "0")}</span>
              {it.pro && <span className="ml-3 rounded border border-accent/50 px-1.5 py-px text-[11px] font-semibold text-accent">PRO</span>}
            </p>
            <h3 className="display mt-5 text-4xl sm:text-[56px]">{it.title}</h3>
            <p className="mt-6 max-w-[44ch] text-lg leading-8 text-muted">{it.body}</p>
          </div>
          <div className={`page-visual lg:h-[400px] ${i % 2 ? "lg:order-1" : ""}`}>{it.preview}</div>
        </div>
      ))}
    </section>
  );
}

// --- previews: small, static pictures of each part of a real kit ---

function Frame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="h-full rounded-2xl border border-border bg-surface p-6">
      <p className="mb-4 flex items-center justify-between font-mono text-[11px] text-muted">
        <span>{label}</span>
        <span>Backend Intern · Coinbook</span>
      </p>
      {children}
    </div>
  );
}

function ScorePreview() {
  return (
    <Frame label="match">
      <div className="flex items-end gap-2">
        <span className="font-mono text-6xl font-semibold tracking-tight">86</span>
        <span className="mb-2 font-mono text-sm text-muted">/ 100</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full w-[86%] rounded-full bg-good" />
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {["Node.js", "Go", "Redis", "Idempotency"].map((s) => (
          <li key={s} className="flex items-center gap-2"><Check size={14} className="text-good" /> {s}</li>
        ))}
        <li className="flex items-center gap-2 text-muted"><Minus size={14} className="text-warn" /> Kafka · not claimed</li>
      </ul>
    </Frame>
  );
}

function EmailPreview() {
  return (
    <Frame label="cold email">
      <p className="font-mono text-[11px] text-muted">SUBJECT</p>
      <p className="mt-1 text-sm font-medium">Backend intern who has shipped idempotent payment flows</p>
      <div className="mt-4 space-y-2 text-[13px] leading-6 text-muted">
        <p className="text-foreground">Hi Neha,</p>
        <p>What I&apos;d bring to Coinbook&apos;s payments team:</p>
        <p>– Idempotent retries for payment providers in Node.js</p>
        <p>– Redis locking so a payout batch never runs twice</p>
        <p>– 40+ Jest tests on a settlement service</p>
        <p>Open to a 15-minute call this week?</p>
      </div>
    </Frame>
  );
}

function LinkedInPreview() {
  return (
    <Frame label="linkedin + referral">
      <div className="rounded-xl border border-border bg-background p-3.5 text-[13px] leading-6">
        Hi Rohan, I build payment backends in Node.js and Go and I&apos;m applying for Coinbook&apos;s backend internship. Would love to connect and hear how the team works.
        <p className="mt-2 text-right font-mono text-[11px] text-good">178 / 300</p>
      </div>
      <div className="mt-3 rounded-xl border border-dashed border-border p-3.5 text-[13px] leading-6 text-muted">
        <span className="text-foreground">Referral ask:</span> I saw you work on payments at Coinbook. If my background fits, would you be open to referring me?
      </div>
    </Frame>
  );
}

function FollowUpPreview() {
  const rows = [
    { day: "Day 0", text: "Email sent · marked in tracker", done: true },
    { day: "Day 3", text: "Reminder in your inbox, follow-up ready", done: true },
    { day: "Day 7", text: "Final nudge, then mark replied or closed", done: false },
  ];
  return (
    <Frame label="follow-ups">
      <ol className="relative space-y-6 border-l border-border pl-6">
        {rows.map((r) => (
          <li key={r.day} className="relative">
            <span className={`absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full border ${r.done ? "border-foreground bg-foreground" : "border-border bg-background"}`} />
            <p className="font-mono text-xs text-muted">{r.day}</p>
            <p className="mt-0.5 text-sm">{r.text}</p>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

function BulletPreview() {
  return (
    <Frame label="resume bullets">
      <p className="text-sm leading-6">Built idempotent retry handling for 6 payment providers, so a timeout never pays a merchant twice.</p>
      <p className="mt-3 border-l-2 border-good pl-3 text-xs leading-5 text-muted">From your resume: &ldquo;Added retry + idempotency keys to provider integrations (6 providers)&rdquo;</p>
      <p className="mt-6 text-sm leading-6 text-muted line-through decoration-danger/60">Led a team of 10 engineers</p>
      <p className="mt-1 text-xs text-danger">Dropped: not in your resume</p>
    </Frame>
  );
}

function CoverPreview() {
  return (
    <Frame label="cover letter">
      <div className="rounded-lg bg-background p-4 text-[12.5px] leading-6 text-muted">
        <p className="text-foreground">Dear Hiring Team,</p>
        <p className="mt-2">Coinbook asks for engineers who can keep money movement correct under retries. That is the work I did on…</p>
        <div className="mt-3 space-y-1.5" aria-hidden>
          {["w-full", "w-11/12", "w-full", "w-3/4", "w-full", "w-2/3"].map((w, i) => (
            <div key={i} className={`h-1.5 rounded bg-border ${w}`} />
          ))}
        </div>
      </div>
    </Frame>
  );
}

function PdfPreview() {
  return (
    <Frame label="documents">
      <div className="grid grid-cols-2 gap-3">
        {["Resume_Coinbook.pdf", "Cover_Letter_Coinbook.pdf"].map((f) => (
          <div key={f} className="rounded-xl border border-border bg-background p-3">
            <div className="space-y-1.5 rounded-md bg-surface p-3" aria-hidden>
              <div className="h-2 w-1/2 rounded bg-foreground/60" />
              {["w-full", "w-5/6", "w-full", "w-2/3", "w-full", "w-4/5"].map((w, i) => (
                <div key={i} className={`h-1 rounded bg-muted/30 ${w}`} />
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1.5 truncate font-mono text-[11px] text-muted"><FileText size={12} /> {f}</p>
          </div>
        ))}
      </div>
    </Frame>
  );
}
