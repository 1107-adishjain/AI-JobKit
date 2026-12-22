import Link from "next/link";
import { HeaderSignIn } from "./HeaderAuth";
import { SignOutButton } from "./SignOutButton";

export function Header({ email }: { email: string | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="text-base font-semibold tracking-tight">
          Job<span className="text-accent">Kit</span>
        </Link>
        {email ? (
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="font-medium text-muted hover:text-foreground">New kit</Link>
            <Link href="/tracker" className="font-medium text-muted hover:text-foreground">Tracker</Link>
            <span className="hidden max-w-40 truncate text-muted md:inline">{email}</span>
            <SignOutButton />
          </nav>
        ) : (
          <HeaderSignIn />
        )}
      </div>
    </header>
  );
}
