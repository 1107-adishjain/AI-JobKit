"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthModal } from "./AuthModal";

export function HeaderSignIn() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        data-testid="header-sign-in"
        className="rounded-full bg-foreground px-4 py-1.5 text-sm font-medium text-background hover:bg-accent hover:text-accent-fg"
      >
        Sign in
      </button>
      {open && <AuthModal onClose={() => setOpen(false)} onSignedIn={() => { setOpen(false); router.refresh(); }} />}
    </>
  );
}
