import "server-only";
import { cache } from "react";
import { getAccount, type Account } from "./account";
import { createUserClient } from "./supabase/server";

export type SessionUser = { id: string; email: string | null };

/**
 * The signed-in user for page rendering. getClaims() verifies the session JWT
 * locally against the project's public signing key (ES256), so this costs no
 * network round trip. cache() shares one result between the Header and the page
 * within a single request.
 *
 * Pages only read the user's own rows (RLS still applies on every query). API
 * routes that spend credits or money keep calling auth.getUser(), which also
 * catches sessions revoked server-side before the token expires.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
});

/** Credits and Pro flag, fetched once per request. */
export const getSessionAccount = cache(async (userId: string): Promise<Account> => {
  return getAccount(await createUserClient(), userId);
});
