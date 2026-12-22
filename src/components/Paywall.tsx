"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { PACKS, type PackId } from "@/lib/plans";
import { Modal } from "./Modal";

// Shown exactly when the user runs out of kits, right after they've seen
// what a kit is worth. That's the moment they are most willing to pay.
export function Paywall({ onClose, reason = "upgrade" }: { onClose: () => void; reason?: "out_of_kits" | "upgrade" }) {
  const [loading, setLoading] = useState<PackId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(pack: PackId) {
    setLoading(pack);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pack }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Checkout failed");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setLoading(null);
    }
  }

  return (
    <Modal titleId="paywall-title" onClose={onClose} width="lg">
      <p className="text-xs font-semibold uppercase tracking-wider text-accent">{reason === "out_of_kits" ? "Out of free kits" : "Go Pro"}</p>
      <h2 id="paywall-title" className="mt-1 pr-8 font-display text-3xl font-semibold tracking-tight">Apply with a resume made for each job</h2>
      <p className="mt-1 text-sm text-muted">Any pack unlocks tailored resume and cover letter PDFs for every kit, plus more kits.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {(Object.keys(PACKS) as PackId[]).map((id) => {
          const p = PACKS[id];
          const best = id === "pro";
          const perKit = (p.amount / 100 / p.credits).toFixed(1);
          return (
            <div key={id} className={`relative flex flex-col rounded-xl border p-4 ${best ? "border-accent bg-accent-soft" : "border-border bg-surface-2"}`}>
              {best && <span className="absolute -top-2.5 right-3 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-fg">BEST VALUE</span>}
              <p className="text-sm font-medium text-muted">{p.name}</p>
              <p className="mt-1 font-display text-4xl font-bold">{p.label}</p>
              <ul className="mt-3 space-y-1.5 text-sm">
                <li className="flex items-center gap-2"><Check size={14} className="text-good" /> Tailored resume PDF per job</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-good" /> Cover letter PDF per job</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-good" /> {p.credits} more kits · ₹{perKit} each</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-good" /> Follow-up reminder emails</li>
              </ul>
              <button onClick={() => buy(id)} disabled={loading !== null}
                className={`mt-4 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                  best ? "bg-accent text-accent-fg hover:brightness-110" : "border border-border bg-surface hover:border-accent"
                }`}>
                {loading === id && <Loader2 size={14} className="animate-spin" />}
                {loading === id ? "Opening checkout…" : `Get ${p.credits} kits`}
              </button>
            </div>
          );
        })}
      </div>

      {error && <p role="alert" className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      <p className="mt-4 text-xs text-muted">One-time payment, no subscription. Secure checkout by Stripe (test mode: card 4242 4242 4242 4242).</p>
    </Modal>
  );
}
