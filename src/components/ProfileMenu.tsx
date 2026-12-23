"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ListChecks, LogOut, Sparkles } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";

type Props = { email: string; credits: number; isPro: boolean };

// The avatar opens this menu: who you are, what you have left, and sign out.
export function ProfileMenu({ email, credits, isPro }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    await createBrowserSupabase().auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-1.5 rounded-full border border-border py-1 pl-1 pr-2.5 hover:border-foreground"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-fg">
          {email[0]?.toUpperCase()}
        </span>
        <ChevronDown size={14} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" className="animate-fade-in absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
          <div className="border-b border-border p-4">
            <p className="label">Signed in as</p>
            <p className="mt-1 truncate text-sm font-medium">{email}</p>
            <div className="mt-3 flex items-center gap-2">
              <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-xs text-muted">
                {credits} {credits === 1 ? "kit" : "kits"} left
              </span>
              {isPro ? (
                <span className="rounded-full bg-accent px-2.5 py-0.5 font-mono text-xs font-semibold text-accent-fg">PRO</span>
              ) : (
                <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-xs text-muted">Free</span>
              )}
            </div>
          </div>
          <div className="p-1.5 text-sm">
            <Link href="/" role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-surface-2">
              <Sparkles size={15} className="text-muted" /> New kit
            </Link>
            <Link href="/tracker" role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-surface-2">
              <ListChecks size={15} className="text-muted" /> My applications
            </Link>
            <button role="menuitem" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-surface-2">
              <LogOut size={15} className="text-muted" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
