"use client";

import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await createBrowserSupabase().auth.signOut();
        router.refresh();
      }}
      className="rounded-md px-2.5 py-1.5 font-medium text-muted hover:bg-surface hover:text-foreground"
    >
      Sign out
    </button>
  );
}
