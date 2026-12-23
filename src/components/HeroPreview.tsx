import { Check, Lock } from "lucide-react";

// A static picture of a real kit, so the hero shows the product instead of describing it.
export function HeroPreview() {
  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-6 rounded-[2rem] bg-accent/10 blur-3xl" />
      <div className="relative rounded-2xl border border-border bg-surface p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label">Your kit for</p>
            <p className="mt-1 text-[17px] font-semibold tracking-[-0.02em]">Backend Intern · Coinbook</p>
          </div>
          <div className="rounded-xl bg-good-soft px-3 py-1.5 text-right">
            <p className="font-mono text-2xl font-semibold leading-none text-good">86</p>
            <p className="mt-0.5 font-mono text-[10px] text-good">/100 fit</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["Node.js", "Go", "Idempotency", "Redis"].map((s) => (
            <span key={s} className="rounded-full bg-good-soft px-2 py-0.5 font-mono text-[11px] text-good">{s}</span>
          ))}
          <span className="rounded-full bg-warn-soft px-2 py-0.5 font-mono text-[11px] text-warn">Missing: Kafka</span>
        </div>

        <div className="mt-4 flex gap-4 border-b border-border text-[12px]">
          <span className="border-b-2 border-accent pb-2 font-medium text-accent">Cold email</span>
          <span className="pb-2 text-muted">LinkedIn</span>
          <span className="pb-2 text-muted">Referral</span>
          <span className="pb-2 text-muted">Follow-ups</span>
        </div>
        <div className="mt-3 rounded-xl border border-border bg-background/60 p-3.5 text-[12.5px] leading-[1.6]">
          <p className="font-medium">Subject: Backend intern who has shipped idempotent payment flows</p>
          <p className="mt-2 text-muted">What I&apos;d bring:</p>
          <ul className="mt-1 space-y-1">
            {["Idempotent retries for payment providers in Node.js", "Redis locking so a payout batch never runs twice", "40+ Jest tests on a settlement service"].map((t) => (
              <li key={t} className="flex gap-2">
                <Check size={13} className="mt-0.5 shrink-0 text-good" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-accent/40 bg-accent-soft px-3.5 py-2.5">
          <span className="flex items-center gap-2 text-[12.5px] font-medium">
            <Lock size={13} className="text-accent" /> Tailored resume + cover letter PDFs
          </span>
          <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-fg">PRO</span>
        </div>
      </div>
    </div>
  );
}
