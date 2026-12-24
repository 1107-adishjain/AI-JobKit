import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, BellRing, Plus } from "lucide-react";
import { Header } from "@/components/Header";
import { StatusSelect } from "@/components/StatusSelect";
import { getSessionUser } from "@/lib/session";
import { createUserClient } from "@/lib/supabase/server";
import { nextStep, TONE_CLASS } from "@/lib/tracker";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  const supabase = await createUserClient();

  const { data: kits } = await supabase
    .from("kits")
    .select("id, company, role, status, sent_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = kits ?? [];
  const steps = rows.map((k) => nextStep(k.status, k.sent_at));
  const due = steps.filter((s) => s.tone === "due").length;
  const sent = rows.filter((k) => k.status !== "draft").length;
  const replied = rows.filter((k) => k.status === "replied").length;

  return (
    <>
      <Header />
      <main className="animate-fade-up mx-auto max-w-[1120px] px-5 pb-24 pt-12 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label">Tracker</p>
            <h1 className="display mt-2 text-4xl sm:text-5xl">Your applications</h1>
          </div>
          <Link href="/#make" className="group flex items-center gap-2.5 rounded-full bg-accent py-2 pl-5 pr-2 text-sm font-medium text-accent-fg hover:brightness-110">
            New kit
            <span className="grid h-7 w-7 place-items-center rounded-full bg-accent-fg text-accent transition-transform group-hover:rotate-90"><Plus size={15} /></span>
          </Link>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
          {([
            ["Kits", rows.length],
            ["Sent", sent],
            ["Replied", replied],
            ["Follow-ups due", due],
          ] as const).map(([label, n]) => (
            <div key={label} className="bg-background px-5 py-4">
              <dt className="label">{label}</dt>
              <dd className={`mt-1 font-mono text-2xl ${label === "Follow-ups due" && n > 0 ? "text-warn" : ""}`}>{n}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <BellRing size={15} className="text-accent" /> We email you when a follow-up is due, with the message ready.
        </p>

        {rows.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
            <p className="font-medium">No applications yet</p>
            <p className="mt-1 text-sm text-muted">Make your first kit and mark it as sent to start tracking.</p>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-border rounded-2xl border border-border">
            {rows.map((k, i) => {
              const next = steps[i];
              return (
                <li key={k.id} className="grid items-center gap-4 px-5 py-4 transition-colors hover:bg-surface sm:grid-cols-[minmax(0,2fr)_auto_minmax(0,1.3fr)_auto]">
                  <Link href={`/kit/${k.id}`} className="flex min-w-0 items-center gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-surface font-mono text-sm font-semibold">
                      {k.company.trim()[0]?.toUpperCase() ?? "?"}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{k.company}</span>
                      <span className="block truncate text-sm text-muted">{k.role}</span>
                    </span>
                  </Link>
                  <StatusSelect id={k.id} status={k.status} />
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_CLASS[next.tone]}`}>{next.label}</span>
                    <span className="font-mono text-xs text-muted">{new Date(k.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </div>
                  <Link href={`/kit/${k.id}`} aria-label={`Open kit for ${k.company}`} className="flex items-center gap-1 justify-self-start rounded-full border border-border px-3.5 py-1.5 text-xs font-medium hover:border-foreground sm:justify-self-end">
                    View kit <ArrowUpRight size={13} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
