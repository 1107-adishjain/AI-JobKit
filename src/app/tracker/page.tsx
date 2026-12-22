import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { StatusSelect } from "@/components/StatusSelect";
import { createUserClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

/** Which follow-up is due now, based on when the kit was marked sent. */
function followUpDue(status: string, sentAt: string | null): string | null {
  if (!sentAt || (status !== "sent" && status !== "followed_up")) return null;
  const days = (Date.now() - new Date(sentAt).getTime()) / DAY;
  if (status === "sent" && days >= 3) return "Day 3 follow-up due";
  if (status === "followed_up" && days >= 7) return "Day 7 follow-up due";
  return null;
}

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
  const due = rows.filter((k) => followUpDue(k.status, k.sent_at)).length;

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
                  const next = followUpDue(k.status, k.sent_at);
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
                        {next ? <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn">{next}</span> : <span className="text-muted">-</span>}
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
