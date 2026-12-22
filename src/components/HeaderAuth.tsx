"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthModal } from "./AuthModal";

export function HeaderSignIn() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-background">
        Sign in
      </button>
      {open && <AuthModal onClose={() => setOpen(false)} onSignedIn={() => { setOpen(false); router.refresh(); }} />}
    </>
  );
}
