import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isCrossSiteWrite, securityHeaders } from "@/lib/csrf";

const HEADERS = securityHeaders(process.env.NODE_ENV !== "production");

function withHeaders(res: NextResponse) {
  for (const [k, v] of Object.entries(HEADERS)) res.headers.set(k, v);
  return res;
}

// 1) Blocks cross-site writes to the API (CSRF). 2) Refreshes the Supabase
// session cookie so server code always sees a valid user. 3) Adds security headers.
export async function middleware(request: NextRequest) {
  if (isCrossSiteWrite(request)) {
    return withHeaders(NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 }));
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims() refreshes an expired session (writing new cookies) and otherwise
  // verifies the JWT locally, so most requests make no call to Supabase at all.
  await supabase.auth.getClaims();
  return withHeaders(response);
}

export const config = {
  // The Stripe webhook needs its raw body untouched, so skip it along with static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/stripe/webhook).*)"],
};
