import Link from "next/link";
import { SignOutButton } from "./SignOutButton";

export function Header({ email }: { email: string | null }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="text-base font-semibold tracking-tight">
          Job<span className="text-accent">Kit</span>
        </Link>
        {email && (
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/tracker" className="font-medium text-muted hover:text-foreground">Tracker</Link>
            <span className="hidden text-muted sm:inline">{email}</span>
            <SignOutButton />
          </nav>
        )}
      </div>
    </header>
  );
}
