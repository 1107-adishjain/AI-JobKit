import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { StatusSelect } from "@/components/StatusSelect";
import { createUserClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

type NextStep = { label: string; tone: "due" | "todo" | "wait" | "done" };

const fmt = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** What the user should do next for this application, and whether it's due now. */
function nextStep(status: string, sentAt: string | null): NextStep {
  const sent = sentAt ? new Date(sentAt) : null;
  const daysSince = sent ? (Date.now() - sent.getTime()) / DAY : 0;
  switch (status) {
    case "draft":
      return { label: "Send the email", tone: "todo" };
    case "sent":
      if (!sent) return { label: "Follow up in 3 days", tone: "wait" };
      return daysSince >= 3
        ? { label: "Send day 3 follow-up", tone: "due" }
        : { label: `Follow up on ${fmt(new Date(sent.getTime() + 3 * DAY))}`, tone: "wait" };
    case "followed_up":
      if (!sent) return { label: "Final follow-up in 7 days", tone: "wait" };
      return daysSince >= 7
        ? { label: "Send day 7 follow-up", tone: "due" }
        : { label: `Final follow-up on ${fmt(new Date(sent.getTime() + 7 * DAY))}`, tone: "wait" };
    case "replied":
      return { label: "Reply and prepare", tone: "todo" };
    default:
      return { label: "Closed", tone: "done" };
  }
}

const TONE_CLASS: Record<NextStep["tone"], string> = {
  due: "bg-warn-soft text-warn",
  todo: "bg-accent-soft text-accent",
  wait: "bg-surface-2 text-muted",
  done: "text-muted",
};

export default async function TrackerPage() {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: kits } = await supabase
    .from("kits")
    .select("id, company, role, status, sent_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = kits ?? [];
  const due = rows.filter((k) => nextStep(k.status, k.sent_at).tone === "due").length;

  return (
    <>
      <Header email={user.email ?? null} />
      <main className="animate-fade-up mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Your applications</h1>
            <p className="mt-1 text-sm text-muted">
              {rows.length} {rows.length === 1 ? "kit" : "kits"} · {due > 0 ? `${due} follow-up${due === 1 ? "" : "s"} due today` : "no follow-ups due"}
            </p>
          </div>
          <Link href="/" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-fg transition hover:brightness-110">New kit</Link>
        </div>

        {rows.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <p className="font-medium">No applications yet</p>
            <p className="mt-1 text-sm text-muted">Generate your first kit and mark it as sent to start tracking.</p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Next step</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((k) => {
                  const next = nextStep(k.status, k.sent_at);
                  return (
                    <tr key={k.id} className="border-b border-border transition-colors last:border-0 hover:bg-surface-2">
                      <td className="px-4 py-3 font-medium">
                        <Link href={`/kit/${k.id}`} className="hover:text-accent">{k.company}</Link>
                      </td>
                      <td className="px-4 py-3 text-muted">
                        <Link href={`/kit/${k.id}`} className="hover:text-foreground">{k.role}</Link>
                      </td>
                      <td className="px-4 py-3"><StatusSelect id={k.id} status={k.status} /></td>
                      <td className="px-4 py-3">
                        <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_CLASS[next.tone]}`}>{next.label}</span>
                      </td>
                      <td className="px-4 py-3 text-muted tabular-nums">{new Date(k.created_at).toLocaleDateString("en-IN")}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/kit/${k.id}`} className="whitespace-nowrap rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent">
                          View kit
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
