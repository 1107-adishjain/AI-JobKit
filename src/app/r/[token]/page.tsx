import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyActionToken } from "@/lib/action-token";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = {
  followed_up: "you sent the follow-up",
  replied: "they replied",
  rejected: "you were rejected",
};

// Opened from a reminder email. Shows what will change and asks for one click,
// because mail scanners open links by themselves and must not change anything.
export default async function ConfirmAction({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = verifyActionToken(token);
  if (!parsed) redirect("/r/invalid");

  const { data: kit } = await createAdminClient().from("kits").select("company, role").eq("id", parsed.kitId).maybeSingle();
  if (!kit) redirect("/r/invalid");

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="animate-fade-up w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Update your tracker</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{kit.role} · {kit.company}</h1>
        <p className="mt-2 text-sm text-muted">Mark that {LABEL[parsed.action]}?</p>
        <form action="/api/kit-action" method="post" className="mt-6">
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-accent-fg hover:brightness-110">
            Yes, update it
          </button>
        </form>
        <Link href="/tracker" className="mt-3 inline-block text-sm text-muted hover:text-foreground">Open my tracker instead</Link>
      </div>
    </main>
  );
}
