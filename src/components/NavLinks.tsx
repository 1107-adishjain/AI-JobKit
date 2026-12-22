"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListChecks, Sparkles } from "lucide-react";

const LINKS = [
  { href: "/", label: "New kit", icon: Sparkles, match: (p: string) => p === "/" },
  { href: "/tracker", label: "Tracker", icon: ListChecks, match: (p: string) => p.startsWith("/tracker") || p.startsWith("/kit") },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
      {LINKS.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
              active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-foreground"
            }`}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
