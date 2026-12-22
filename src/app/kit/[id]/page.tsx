import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { KitResult } from "@/components/KitResult";
import { StatusSelect } from "@/components/StatusSelect";
import { kitSchema } from "@/lib/kit";
import { createUserClient } from "@/lib/supabase/server";
import { getAccount } from "@/lib/account";
import { PremiumDocs } from "@/components/PremiumDocs";

export const dynamic = "force-dynamic";

// Re-open a saved kit from the tracker: the emails, note and bullets as generated.
export default async function KitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  // RLS limits this to the signed-in user's own kits, so another user's id returns nothing.
  // tailored_resume arrives with the Pro migration; read without it until that has run.
  const full = await supabase
    .from("kits")
    .select("id, status, output, created_at, tailored_resume")
    .eq("id", id)
    .maybeSingle();
  const row: { id: string; status: string; output: unknown; created_at: string; tailored_resume?: unknown } | null = full.error
    ? (await supabase.from("kits").select("id, status, output, created_at").eq("id", id).maybeSingle()).data
    : full.data;
  if (!row) notFound();

  const parsed = kitSchema.safeParse(row.output);
  if (!parsed.success) notFound();
  const { isPro } = await getAccount(supabase, user.id);

  return (
    <>
      <Header email={user.email ?? null} />
      <main className="animate-fade-up mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link href="/tracker" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium transition hover:border-accent">
            <ArrowLeft size={16} /> All applications
          </Link>
          <div className="flex items-center gap-3 text-sm text-muted">
            <span>Created {new Date(row.created_at).toLocaleDateString("en-IN")}</span>
            <StatusSelect id={row.id} status={row.status} />
          </div>
        </div>
        <KitResult kit={parsed.data} extra={<PremiumDocs kitId={row.id} isPro={isPro} hasTailoredResume={!!row.tailored_resume} />} />
      </main>
    </>
  );
}
