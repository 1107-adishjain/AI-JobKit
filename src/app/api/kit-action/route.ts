import { NextResponse } from "next/server";
import { verifyActionToken } from "@/lib/action-token";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Which status each action may move a kit from. Anything else is ignored, so an
// old email can't, say, reopen a kit the user has since marked rejected.
const ALLOWED_FROM: Record<string, string[]> = {
  followed_up: ["sent", "followed_up"],
  replied: ["draft", "sent", "followed_up"],
  rejected: ["draft", "sent", "followed_up", "replied"],
};

// The confirm page's form posts here. Only a POST changes anything.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = form?.get("token");
  const parsed = typeof token === "string" ? verifyActionToken(token) : null;
  const origin = new URL(request.url).origin;
  if (!parsed) return NextResponse.redirect(new URL("/r/invalid", origin), 303);

  const { error } = await createAdminClient()
    .from("kits")
    .update({ status: parsed.action })
    .eq("id", parsed.kitId)
    .in("status", ALLOWED_FROM[parsed.action]);
  if (error) console.error("kit-action: update failed", error);

  return NextResponse.redirect(new URL(`/r/done?status=${parsed.action}`, origin), 303);
}
