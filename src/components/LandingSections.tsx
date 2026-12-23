import { ArrowRight, FileDown } from "lucide-react";
import { HowItWorks } from "./HowItWorks";
import { KitShowcase } from "./KitShowcase";
import { PricingTable } from "./PricingTable";

export function LandingSections({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="mt-28 space-y-28">
      <KitShowcase />

      <section className="relative overflow-hidden rounded-3xl border border-accent/40 bg-accent-soft p-8 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="label flex items-center gap-2 text-accent"><FileDown size={13} /> Pro</p>
            <h2 className="display mt-3 text-3xl sm:text-4xl">Apply with a resume made for each job.</h2>
            <p className="mt-3 max-w-[60ch] text-[15px] leading-7 text-muted">
              Any pack unlocks two PDFs for every kit: your resume rewritten for that job (same facts, the right ones first)
              and a formatted cover letter. Download, attach, apply.
            </p>
          </div>
          <a href="#pricing" className="group flex items-center gap-3 self-start rounded-full bg-accent py-2.5 pl-6 pr-2.5 text-[15px] font-medium text-accent-fg hover:brightness-110">
            See packs
            <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-fg text-accent transition-transform group-hover:translate-x-0.5"><ArrowRight size={16} /></span>
          </a>
        </div>
      </section>

      <HowItWorks />

      <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-20">
        <p className="label">Pricing</p>
        <h2 id="pricing-title" className="display mt-3 text-4xl sm:text-5xl">Start free. Pay once when it works for you.</h2>
        <div className="mt-10">
          <PricingTable signedIn={signedIn} />
        </div>
      </section>

      <footer className="flex flex-col gap-2 border-t border-border pt-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono">JobKit</span>
        <span>Uploaded files are read once and never stored. The text is saved with your kit so you can download PDFs later.</span>
      </footer>
    </div>
  );
}
