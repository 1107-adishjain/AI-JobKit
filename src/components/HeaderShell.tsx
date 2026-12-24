import Link from "next/link";

// Static header for loading screens: same frame as Header, no data, so it shows instantly.
export function HeaderShell() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-foreground font-mono text-sm font-bold text-background">jk</span>
          <span className="text-[17px] font-semibold tracking-[-0.02em]">JobKit</span>
        </Link>
        <span className="h-9 w-24 animate-pulse rounded-full bg-surface" />
      </div>
    </header>
  );
}

export function Bar({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-md bg-surface ${className}`} />;
}
