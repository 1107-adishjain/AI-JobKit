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
      className="font-medium text-muted hover:text-foreground"
    >
      Sign out
    </button>
  );
}
