"use client";

import { useState } from "react";
import { Check, Minus, ShieldCheck } from "lucide-react";
import type { Kit } from "@/lib/kit";
import { CopyButton } from "./CopyButton";

const TABS = [
  { id: "email", label: "Cold email" },
  { id: "linkedin", label: "LinkedIn note" },
  { id: "referral", label: "Referral ask" },
  { id: "followups", label: "Follow-ups" },
  { id: "why", label: "\u201cWhy us?\u201d answer" },
  { id: "bullets", label: "Resume bullets" },
  { id: "cover", label: "Cover letter" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function ScoreMeter({ score }: { score: number }) {
  const verdict = score >= 75 ? "Strong fit" : score >= 50 ? "Decent fit" : "Long shot";
  const bar = score >= 75 ? "bg-good" : score >= 50 ? "bg-warn" : "bg-danger";
  return (
    <div className="w-full sm:w-60">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono text-5xl font-semibold tracking-tight tabular-nums">{score}</span>
        <span className="font-mono text-xs text-muted">/ 100 · {verdict}</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2" role="meter" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} aria-label="Match score">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

// One piece of writing, shown like a document: what it is on top, the text below.
function Doc({ title, meta, copy, children }: { title: string; meta?: string; copy?: string; children: React.ReactNode }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface">
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 sm:px-7">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title}</p>
          {meta && <p className="truncate text-xs text-muted">{meta}</p>}
        </div>
        {copy && <CopyButton text={copy} />}
      </header>
      <div className="px-5 py-6 sm:px-7">{children}</div>
    </article>
  );
}

function Body({ text }: { text: string }) {
  return <p className="max-w-[68ch] whitespace-pre-wrap text-[15px] leading-7">{text}</p>;
}

function Subject({ text }: { text: string }) {
  return (
    <div className="mb-5 border-b border-dashed border-border pb-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Subject</p>
      <p className="mt-1 text-[15px] font-medium">{text}</p>
    </div>
  );
}

export function KitResult({ kit, footer, extra }: { kit: Kit; footer?: React.ReactNode; extra?: React.ReactNode }) {
  const [tab, setTab] = useState<TabId>("email");
  // Kits saved before referral / why-us existed have them empty: hide those tabs.
  const tabs = TABS.filter((t) => (t.id === "referral" ? kit.referralNote : t.id === "why" ? kit.whyCompany : true));

  return (
    <section aria-label="Your application kit">
      <div className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="label">Your kit for</p>
          <h2 className="display mt-3 text-3xl sm:text-[40px]">{kit.role}</h2>
          <p className="mt-2 text-lg text-muted">{kit.company}</p>
        </div>
        <ScoreMeter score={kit.matchScore} />
      </div>

      {kit.matchScore < 40 && (
        <p className="mt-6 border-l-2 border-warn pl-4 text-sm leading-6 text-muted">
          This role is a long shot for your current resume. The outreach below is honest about that, but roles that match
          your skills will get far more replies.
        </p>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-[auto_1fr] sm:gap-x-8">
        <p className="label pt-1.5">You have</p>
        <ul className="flex flex-wrap gap-1.5">
          {kit.matchedSkills.map((s) => (
            <li key={s} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[13px]">
              <Check size={13} className="text-good" /> {s}
            </li>
          ))}
        </ul>
        {kit.missingSkills.length > 0 && (
          <>
            <p className="label pt-1.5">Missing</p>
            <ul className="flex flex-wrap gap-1.5">
              {kit.missingSkills.map((s) => (
                <li
                  key={s}
                  title="The job asks for this. Your resume doesn't show it, so we didn't claim it."
                  className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border px-2 py-1 text-[13px] text-muted"
                >
                  <Minus size={13} className="text-warn" /> {s}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {extra}

      <div className="mt-10 grid gap-6 lg:grid-cols-[200px_1fr] lg:gap-10">
        <div role="tablist" aria-orientation="vertical" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm ${
                tab === t.id ? "bg-surface font-medium text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              <span className={`font-mono text-[11px] ${tab === t.id ? "text-accent" : "text-muted"}`}>{String(i + 1).padStart(2, "0")}</span>
              {t.label}
            </button>
          ))}
        </div>

        <div key={tab} className="animate-fade-in min-w-0 space-y-4">
          {tab === "email" && (
            <Doc title="Cold email" meta="To the hiring manager" copy={`Subject: ${kit.coldEmail.subject}\n\n${kit.coldEmail.body}`}>
              <Subject text={kit.coldEmail.subject} />
              <Body text={kit.coldEmail.body} />
            </Doc>
          )}
          {tab === "linkedin" && (
            <Doc title="LinkedIn note" meta={`${kit.linkedinNote.length} / 300 characters · fits a connection request`} copy={kit.linkedinNote}>
              <Body text={kit.linkedinNote} />
            </Doc>
          )}
          {tab === "referral" && (
            <Doc title="Referral ask" meta="Send to an engineer who works there" copy={kit.referralNote}>
              <Body text={kit.referralNote} />
            </Doc>
          )}
          {tab === "why" && (
            <Doc title={"\u201cWhy us?\u201d answer"} meta={'For the "Why do you want to work here?" field'} copy={kit.whyCompany}>
              <Body text={kit.whyCompany} />
            </Doc>
          )}
          {tab === "followups" &&
            kit.followUps.map((f) => (
              <Doc key={f.day} title={`Day ${f.day} follow-up`} meta={f.day === 3 ? "If there's no reply after 3 days" : "Last nudge, a week after sending"} copy={`Subject: ${f.subject}\n\n${f.body}`}>
                <Subject text={f.subject} />
                <Body text={f.body} />
              </Doc>
            ))}
          {tab === "bullets" && (
            <Doc title="Resume bullets" meta="Rewritten for this job">
              <p className="mb-5 flex items-center gap-1.5 text-xs text-muted">
                <ShieldCheck size={14} className="text-good" />
                Every bullet is traced to a line in your resume. Anything we couldn&apos;t trace was removed.
              </p>
              {kit.bullets.length === 0 ? (
                <p className="text-sm leading-6 text-muted">
                  None of your resume lines match this job closely enough to tailor. We don&apos;t invent experience, so there
                  are no bullets here. Check the missing skills above.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {kit.bullets.map((b) => (
                    <li key={b.text} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-[15px] leading-7">{b.text}</p>
                        <p className="mt-1.5 text-xs leading-5 text-muted">From your resume: &ldquo;{b.source.replace(/^[\s•\-–*]+/, "")}&rdquo;</p>
                      </div>
                      <CopyButton text={b.text} />
                    </li>
                  ))}
                </ul>
              )}
            </Doc>
          )}
          {tab === "cover" && (
            <Doc title="Cover letter" copy={kit.coverLetter}>
              <Body text={kit.coverLetter} />
            </Doc>
          )}
        </div>
      </div>

      {footer && <div className="mt-10 border-t border-border pt-6">{footer}</div>}
    </section>
  );
}
