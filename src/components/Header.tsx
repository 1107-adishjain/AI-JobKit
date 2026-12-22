import Link from "next/link";
import { HeaderSignIn } from "./HeaderAuth";
import { SignOutButton } from "./SignOutButton";

export function Header({ email }: { email: string | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent font-display text-base font-bold text-accent-fg">J</span>
          <span className="font-display text-xl font-bold tracking-tight">JobKit</span>
        </Link>
        {email ? (
          <nav className="flex items-center gap-1 text-sm sm:gap-2">
            <Link href="/" className="rounded-md px-2.5 py-1.5 font-medium text-muted hover:bg-surface hover:text-foreground">New kit</Link>
            <Link href="/tracker" className="rounded-md px-2.5 py-1.5 font-medium text-muted hover:bg-surface hover:text-foreground">Tracker</Link>
            <span className="mx-1 hidden max-w-44 truncate text-xs text-muted md:inline">{email}</span>
            <SignOutButton />
          </nav>
        ) : (
          <HeaderSignIn />
        )}
      </div>
    </header>
  );
}
