import { ShieldCheck, Timer, Send } from "lucide-react";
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
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Upload a job post and your resume. Get outreach that&apos;s ready to send.
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            A cold email, a LinkedIn note, two follow-ups and tailored resume bullets in about 15 seconds,
            written only from what&apos;s really on your resume.
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted">
            <li className="flex items-center gap-1.5"><Timer size={15} className="text-accent" /> ~15 seconds per job</li>
            <li className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-good" /> No invented skills</li>
            <li className="flex items-center gap-1.5"><Send size={15} className="text-accent" /> Email + LinkedIn ready</li>
          </ul>
        </div>

        {paid && (
          <p role="status" className="mx-auto mt-6 max-w-2xl rounded-lg bg-good-soft px-3 py-2 text-center text-sm text-good">
            Payment received. Your kits are added as soon as Stripe confirms it, usually within a few seconds.
          </p>
        )}

        <div className="mt-8">
          <Workspace signedIn={!!user} initialCredits={credits} />
        </div>
      </main>
    </>
  );
}
