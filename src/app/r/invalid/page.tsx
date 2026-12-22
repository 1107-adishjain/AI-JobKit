import Link from "next/link";

export default function Invalid() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-warn">Link expired</p>
        <p className="mt-3 text-sm text-muted">This link has expired or isn&apos;t valid. You can update the status from your tracker.</p>
        <Link href="/tracker" className="mt-5 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-fg hover:brightness-110">
          Open my tracker
        </Link>
      </div>
    </main>
  );
}
