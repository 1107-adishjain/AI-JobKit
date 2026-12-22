import Link from "next/link";
import { HeaderSignIn } from "./HeaderAuth";
import { NavLinks } from "./NavLinks";
import { SignOutButton } from "./SignOutButton";

export function Header({ email }: { email: string | null }) {
  const initial = email?.[0]?.toUpperCase() ?? "?";
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent font-display text-base font-bold text-accent-fg">J</span>
          <span className="font-display text-xl font-bold tracking-tight">JobKit</span>
        </Link>
        {email ? (
          <div className="flex items-center gap-2 sm:gap-3">
            <NavLinks />
            <span title={email} className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface-2 text-xs font-semibold text-muted">
              {initial}
            </span>
            <SignOutButton />
          </div>
        ) : (
          <HeaderSignIn />
        )}
      </div>
    </header>
  );
}
