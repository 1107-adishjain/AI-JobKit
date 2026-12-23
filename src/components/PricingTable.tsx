"use client";

import { readJson } from "@/lib/http";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { PACKS, type PackId } from "@/lib/plans";
import { AuthModal } from "./AuthModal";

const FREE = ["3 kits", "Match score + missing skills", "Cold email, LinkedIn note, referral ask", "Follow-ups + tracker"];
const PAID = ["Tailored resume PDF for every job", "Cover letter PDF for every job", "Follow-up reminder emails", "Everything in Free"];

export function PricingTable({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState<PackId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  async function buy(pack: PackId) {
    if (!signedIn) return setShowAuth(true);
    setLoading(pack);
    setError(null);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pack }) });
      const data = await readJson(res);
      if (!res.ok || !data.url) throw new Error(data.error || "Checkout failed");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setLoading(null);
    }
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col rounded-2xl border border-border p-6">
          <p className="label">Free</p>
          <p className="display mt-3 text-5xl">₹0</p>
          <p className="mt-1 text-sm text-muted">Try it on real jobs.</p>
          <ul className="mt-5 flex-1 space-y-2.5 text-sm">
            {FREE.map((f) => <li key={f} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-muted" />{f}</li>)}
          </ul>
          <a href="#make" className="mt-6 rounded-full border border-border px-5 py-2.5 text-center text-sm font-medium hover:border-foreground">
            Start free
          </a>
        </div>

        {(Object.keys(PACKS) as PackId[]).map((id) => {
          const p = PACKS[id];
          const best = id === "pro";
          return (
            <div key={id} className={`relative flex flex-col rounded-2xl border p-6 ${best ? "border-accent bg-accent-soft" : "border-border"}`}>
              {best && <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 font-mono text-[11px] font-semibold text-accent-fg">BEST VALUE</span>}
              <p className="label">{p.name}</p>
              <p className="display mt-3 text-5xl">{p.label}</p>
              <p className="mt-1 text-sm text-muted">{p.credits} kits · ₹{(p.amount / 100 / p.credits).toFixed(1)} each · one-time</p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {PAID.map((f) => <li key={f} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-accent" />{f}</li>)}
              </ul>
              <button
                onClick={() => buy(id)}
                disabled={loading !== null}
                data-testid={`buy-${id}`}
                className={`mt-6 flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${
                  best ? "bg-accent text-accent-fg hover:brightness-110" : "bg-foreground text-background hover:bg-accent hover:text-accent-fg"
                }`}
              >
                {loading === id && <Loader2 size={15} className="animate-spin" />}
                {loading === id ? "Opening checkout…" : signedIn ? `Buy ${p.credits} kits` : `Sign in to buy`}
              </button>
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      <p className="mt-4 text-center text-xs text-muted">Secure checkout by Stripe. Test mode: card 4242 4242 4242 4242, any future date, any CVC.</p>
      {showAuth && (
        <AuthModal reason="Sign in first, then pick your pack." onClose={() => setShowAuth(false)} onSignedIn={() => { setShowAuth(false); router.refresh(); }} />
      )}
    </>
  );
}
