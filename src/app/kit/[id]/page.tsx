import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { KitResult } from "@/components/KitResult";
import { StatusSelect } from "@/components/StatusSelect";
import { kitSchema } from "@/lib/kit";
import { createUserClient } from "@/lib/supabase/server";
import { getSessionAccount, getSessionUser } from "@/lib/session";
import { PremiumDocs } from "@/components/PremiumDocs";

export const dynamic = "force-dynamic";

// Re-open a saved kit from the tracker: the emails, note and bullets as generated.
export default async function KitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/");
  const supabase = await createUserClient();

  // RLS limits this to the signed-in user's own kits, so another user's id returns nothing.
  // Only whether a tailored resume exists matters here, not its contents. The kit and the
  // account load in parallel (the account is shared with the Header via cache()).
  const [{ data: row }, { isPro }] = await Promise.all([
    supabase.from("kits").select("id, status, output, created_at, has_resume:tailored_resume").eq("id", id).maybeSingle(),
    getSessionAccount(user.id),
  ]);
  if (!row) notFound();

  const parsed = kitSchema.safeParse(row.output);
  if (!parsed.success) notFound();

  return (
    <>
      <Header />
      <main className="animate-fade-up mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link href="/tracker" className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-medium hover:border-foreground">
            <ArrowLeft size={16} /> All applications
          </Link>
          <div className="flex items-center gap-3 text-sm text-muted">
            <span>Created {new Date(row.created_at).toLocaleDateString("en-IN")}</span>
            <StatusSelect id={row.id} status={row.status} align="right" />
          </div>
        </div>
        <KitResult kit={parsed.data} extra={<PremiumDocs kitId={row.id} isPro={isPro} hasTailoredResume={!!row.has_resume} />} />
      </main>
    </>
  );
}
