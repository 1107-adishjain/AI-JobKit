"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { PACKS, type PackId } from "@/lib/plans";

// Shown exactly when the user runs out of kits, right after they've seen
// what a kit is worth. That's the moment they are most willing to pay.
export function Paywall({ onClose }: { onClose: () => void }) {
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
    <div role="dialog" aria-modal="true" aria-labelledby="paywall-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="paywall-title" className="text-lg font-semibold">You&apos;ve used your free kits</h2>
            <p className="mt-1 text-sm text-muted">
              Each kit takes 20+ minutes to write by hand. Keep applying in seconds.
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-background">
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {(Object.keys(PACKS) as PackId[]).map((id) => {
            const p = PACKS[id];
            const perKit = (p.amount / 100 / p.credits).toFixed(1);
            return (
              <div key={id} className={`rounded-xl border p-4 ${id === "pro" ? "border-accent" : "border-border"}`}>
                {id === "pro" && <p className="mb-1 text-xs font-semibold text-accent">Best value</p>}
                <p className="font-medium">{p.name}</p>
                <p className="mt-1 text-2xl font-semibold">{p.label}</p>
                <p className="text-sm text-muted">{p.credits} kits · ₹{perKit} per application</p>
                <button
                  onClick={() => buy(id)}
                  disabled={loading !== null}
                  className={`mt-4 w-full rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-60 ${
                    id === "pro" ? "bg-accent text-white hover:opacity-90" : "border border-border hover:bg-background"
                  }`}
                >
                  {loading === id ? "Opening checkout…" : `Get ${p.credits} kits`}
                </button>
              </div>
            );
          })}
        </div>

        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <p className="mt-4 text-xs text-muted">One-time payment, no subscription. Test mode: use card 4242 4242 4242 4242.</p>
      </div>
    </div>
  );
}
