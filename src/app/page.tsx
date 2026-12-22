import Link from "next/link";
import { Workspace } from "@/components/Workspace";
import { Header } from "@/components/Header";
import { createUserClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { paid } = await searchParams;
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();

  let credits: number | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("credits").eq("id", user.id).single();
    credits = data?.credits ?? 0;
  }

  return (
    <>
      <Header email={user?.email ?? null} />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            From job post to send-ready outreach in 60 seconds.
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Paste a job description and your resume. Get a cold email, a LinkedIn note, follow-ups and tailored resume
            bullets, built only from what&apos;s really on your resume.
          </p>
        </div>

        {paid && (
          <p role="status" className="mt-6 rounded-lg bg-good-soft px-3 py-2 text-sm text-good">
            Payment received. Your kits are added as soon as Stripe confirms it, usually within seconds. Refresh if
            the count hasn&apos;t changed. <Link href="/" className="underline">Refresh</Link>
          </p>
        )}

        <div className="mt-8">
          <Workspace signedIn={!!user} initialCredits={credits} />
        </div>
      </main>
    </>
  );
}
