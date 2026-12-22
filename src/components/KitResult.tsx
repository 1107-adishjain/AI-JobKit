"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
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

function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 75 ? "bg-good-soft text-good" : score >= 50 ? "bg-warn-soft text-warn" : "bg-danger-soft text-danger";
  const verdict = score >= 75 ? "Strong fit" : score >= 50 ? "Decent fit" : "Long shot";
  return (
    <div className={`flex items-baseline gap-2 rounded-lg px-3 py-2 ${tone}`}>
      <span className="font-display text-4xl font-bold tabular-nums">{score}</span>
      <span className="text-sm font-medium">/ 100 · {verdict}</span>
    </div>
  );
}

function Block({ title, text, hint }: { title?: string; text: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {title && <p className="mb-2 text-sm font-medium">{title}</p>}
          <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{text}</p>
        </div>
        <CopyButton text={title?.startsWith("Subject: ") ? `${title}\n\n${text}` : text} />
      </div>
      {hint && <p className="mt-3 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function KitResult({ kit, footer, extra }: { kit: Kit; footer?: React.ReactNode; extra?: React.ReactNode }) {
  const [tab, setTab] = useState<TabId>("email");
  // Kits saved before referral / why-us existed have them empty: hide those tabs.
  const tabs = TABS.filter((t) => (t.id === "referral" ? kit.referralNote : t.id === "why" ? kit.whyCompany : true));

  return (
    <section aria-label="Your application kit" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Your kit for</p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight">
            {kit.role} · {kit.company}
          </h2>
        </div>
        <ScoreBadge score={kit.matchScore} />
      </div>

      {kit.matchScore < 40 && (
        <p className="mt-4 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm text-warn">
          This role is a long shot for your current resume. The outreach below is honest about that, but roles that
          match your skills will get far more replies.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {kit.matchedSkills.map((s) => (
          <span key={s} className="rounded-full bg-good-soft px-2.5 py-0.5 text-xs font-medium text-good">{s}</span>
        ))}
        {kit.missingSkills.map((s) => (
          <span key={s} className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn" title="The job asks for this. Your resume doesn't show it, so we didn't claim it.">
            Missing: {s}
          </span>
        ))}
      </div>

      {extra}

      <div role="tablist" className="mt-5 flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div key={tab} className="animate-fade-in mt-4 space-y-3">
        {tab === "email" && <Block title={`Subject: ${kit.coldEmail.subject}`} text={kit.coldEmail.body} />}
        {tab === "linkedin" && (
          <Block text={kit.linkedinNote} hint={`${kit.linkedinNote.length} / 300 characters, fits a LinkedIn connection note.`} />
        )}
        {tab === "referral" && (
          <Block text={kit.referralNote} hint="Send this to an engineer who works there. A referral gets far more replies than a cold application." />
        )}
        {tab === "why" && (
          <Block text={kit.whyCompany} hint={'Paste into the "Why do you want to work here?" field on the application form.'} />
        )}
        {tab === "followups" &&
          kit.followUps.map((f) => <Block key={f.day} title={`Day ${f.day} · ${f.subject}`} text={f.body} />)}
        {tab === "bullets" && (
          <>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <ShieldCheck size={14} className="text-good" />
              Every bullet is traced to a line in your resume. Anything we couldn&apos;t trace was removed.
            </p>
            {kit.bullets.length === 0 && (
              <p className="rounded-xl border border-border bg-surface-2 p-4 text-sm text-muted">
                None of your resume lines match this job closely enough to tailor. We don&apos;t invent experience, so
                there are no bullets here. Check the missing skills above.
              </p>
            )}
            {kit.bullets.map((b) => (
              <div key={b.text} className="rounded-xl border border-border bg-surface-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm leading-6">{b.text}</p>
                  <CopyButton text={b.text} />
                </div>
                <p className="mt-2 border-l-2 border-good pl-2 text-xs text-muted">From your resume: “{b.source.replace(/^[\s•\-–*]+/, "")}”</p>
              </div>
            ))}
          </>
        )}
        {tab === "cover" && <Block text={kit.coverLetter} />}
      </div>

      {footer && <div className="mt-5 border-t border-border pt-4">{footer}</div>}
    </section>
  );
}
