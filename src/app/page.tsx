import { ArrowDown, Eye } from "lucide-react";
import { Header } from "@/components/Header";
import { HeroPreview } from "@/components/HeroPreview";
import { LandingSections } from "@/components/LandingSections";
import { Workspace } from "@/components/Workspace";
import { getAccount } from "@/lib/account";
import { createUserClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { paid } = await searchParams;
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  const account = user ? await getAccount(supabase, user.id) : null;

  return (
    <>
      <Header />
      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
          <div aria-hidden className="pointer-events-none absolute -left-32 -top-32 h-[480px] w-[480px] rounded-full bg-accent/15 blur-[100px]" />
          <div className="animate-fade-up relative mx-auto grid max-w-[1120px] items-center gap-12 px-5 pb-16 pt-14 sm:px-8 lg:grid-cols-12 lg:pt-20">
            <div className="lg:col-span-7">
              <p className="label flex items-center gap-2.5">
                <span className="animate-blink h-1.5 w-1.5 rounded-full bg-good" /> Built for job seekers
              </p>
              <h1 className="display mt-5 text-[clamp(2.6rem,6.4vw,4.9rem)]">
                <span className="block">Job post in.</span>
                <span className="shine block pb-1">Outreach out.</span>
              </h1>
              <p className="mt-5 max-w-[52ch] text-[17px] leading-[1.65] text-muted">
                Upload your resume and the job. In about 15 seconds you get a match score, a cold email, a LinkedIn note,
                a referral ask, follow-ups and tailored resume bullets. Every line comes from your real experience.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#make" className="group flex items-center gap-3 rounded-full bg-accent py-2.5 pl-6 pr-2.5 text-[15px] font-medium text-accent-fg hover:brightness-110">
                  Make my kit
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-fg text-accent transition-transform duration-300 group-hover:translate-y-0.5">
                    <ArrowDown size={16} />
                  </span>
                </a>
                <a href="#make" className="flex items-center gap-2 rounded-full border border-border px-5 py-3 text-[15px] hover:border-foreground">
                  <Eye size={16} /> 3 free kits, no card
                </a>
              </div>
              <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2">
                {["Match score out of 100", "Only your real experience", "Follow-up reminders by email"].map((t) => (
                  <li key={t} className="label normal-case tracking-[0.04em]">— {t}</li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-5">
              <HeroPreview />
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1120px] px-5 pb-24 sm:px-8">
          {paid && (
            <p role="status" className="mb-8 rounded-xl border border-good/30 bg-good-soft px-4 py-3 text-sm text-good">
              Payment received. Pro and your extra kits are on your account as soon as Stripe confirms it, usually within a few seconds.
            </p>
          )}

          <section id="make" className="scroll-mt-20">
            <Workspace signedIn={!!user} initialCredits={account?.credits ?? null} isPro={account?.isPro ?? false} />
          </section>

          <LandingSections signedIn={!!user} />
        </div>
      </main>
    </>
  );
}
