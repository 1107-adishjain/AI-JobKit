"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthModal } from "./AuthModal";

export function HeaderSignIn() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-lg border border-border bg-surface px-3.5 py-1.5 text-sm font-semibold hover:border-accent">
        Sign in
      </button>
      {open && <AuthModal onClose={() => setOpen(false)} onSignedIn={() => { setOpen(false); router.refresh(); }} />}
    </>
  );
}
