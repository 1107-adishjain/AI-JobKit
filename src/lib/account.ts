import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Account = { credits: number; isPro: boolean };

/** The signed-in user's credits and Pro flag. Works before the Pro migration has run (isPro false). */
export async function getAccount(supabase: SupabaseClient, userId: string): Promise<Account> {
  const withPro = await supabase.from("profiles").select("credits, is_pro").eq("id", userId).maybeSingle();
  if (!withPro.error) {
    return { credits: withPro.data?.credits ?? 0, isPro: !!withPro.data?.is_pro };
  }
  const basic = await supabase.from("profiles").select("credits").eq("id", userId).maybeSingle();
  return { credits: basic.data?.credits ?? 0, isPro: false };
}
