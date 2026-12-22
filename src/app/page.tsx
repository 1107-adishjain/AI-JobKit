import { Gauge, ShieldCheck, Timer } from "lucide-react";
import { LandingSections } from "@/components/LandingSections";
import { Workspace } from "@/components/Workspace";
import { Header } from "@/components/Header";
import { createUserClient } from "@/lib/supabase/server";
import { getAccount } from "@/lib/account";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { paid } = await searchParams;
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();

  const account = user ? await getAccount(supabase, user.id) : null;
  const credits = account?.credits ?? null;

  return (
    <>
      <Header email={user?.email ?? null} />
      <div className="hero-glow">
        <main className="animate-fade-up mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Built for job seekers sending 20+ applications a week
            </p>
            <h1 className="mt-5 font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight text-balance sm:text-7xl">
              Job post in. <span className="text-accent">Outreach out.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
              Upload your resume and a job description. See your match score, then get a cold email, LinkedIn note,
              two follow-ups and tailored resume bullets, written only from what&apos;s really on your resume.
            </p>
            <ul className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
              <li className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5"><Gauge size={15} className="text-accent" /> Match score out of 100</li>
              <li className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5"><Timer size={15} className="text-accent" /> ~15 seconds per job</li>
              <li className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5"><ShieldCheck size={15} className="text-good" /> Zero invented skills</li>
            </ul>
          </div>

          {paid && (
            <p role="status" className="mx-auto mt-8 max-w-2xl rounded-lg border border-good/30 bg-good-soft px-3 py-2 text-center text-sm text-good">
              Payment received. Your kits are added as soon as Stripe confirms it, usually within a few seconds.
            </p>
          )}

          <div className="mt-12">
            <Workspace signedIn={!!user} initialCredits={credits} isPro={account?.isPro ?? false} />
          </div>

          <LandingSections />
        </main>
      </div>
    </>
  );
}
