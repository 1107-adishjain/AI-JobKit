import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";

// Google sends the user back here after sign-in. Swap the code for a session.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  // Only redirect to our own pages, never to a URL taken from the query string.
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (code) {
    const supabase = await createUserClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(target, url.origin));
}
