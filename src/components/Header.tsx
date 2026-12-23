import Link from "next/link";
import { getAccount } from "@/lib/account";
import { createUserClient } from "@/lib/supabase/server";
import { HeaderSignIn } from "./HeaderAuth";
import { NavLinks } from "./NavLinks";
import { ProfileMenu } from "./ProfileMenu";
import { ThemeToggle } from "./ThemeToggle";

export async function Header() {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  const account = user ? await getAccount(supabase, user.id) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-foreground font-mono text-sm font-bold text-background">jk</span>
          <span className="text-[17px] font-semibold tracking-[-0.02em]">JobKit</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          {user && <NavLinks />}
          <ThemeToggle />
          {user && account ? (
            <ProfileMenu email={user.email ?? "?"} credits={account.credits} isPro={account.isPro} />
          ) : (
            <HeaderSignIn />
          )}
        </div>
      </div>
    </header>
  );
}
