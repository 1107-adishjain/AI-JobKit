import Link from "next/link";

const MESSAGE: Record<string, string> = {
  followed_up: "Marked as followed up. We'll remind you about the final follow-up in a few days.",
  replied: "Marked as replied. Good luck with the next step!",
  rejected: "Marked as rejected. On to the next one.",
};

export default async function Done({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "" } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="animate-fade-up w-full max-w-md rounded-2xl border border-good/30 bg-surface p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-good">Tracker updated</p>
        <p className="mt-3 text-sm">{MESSAGE[status] ?? "Your tracker is up to date."}</p>
        <Link href="/tracker" className="mt-5 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-fg hover:brightness-110">
          Open my tracker
        </Link>
      </div>
    </main>
  );
}
