// CSRF guard for cookie-authenticated API calls. A browser always sends Origin
// (or Sec-Fetch-Site) on a cross-site POST, so a state-changing request is
// accepted only when it comes from our own pages.

const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Routes called by other servers, which authenticate with their own signature or secret. */
const EXEMPT = ["/api/stripe/webhook", "/api/cron/"];

export function isCrossSiteWrite(req: { method: string; url: string; headers: Headers }): boolean {
  if (!UNSAFE.has(req.method.toUpperCase())) return false;
  const url = new URL(req.url);
  if (!url.pathname.startsWith("/api/") || EXEMPT.some((p) => url.pathname.startsWith(p))) return false;

  const origin = req.headers.get("origin");
  if (origin) {
    // Behind a proxy (Vercel) the request URL can differ from what the browser used; trust the forwarded host.
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;
    try {
      return new URL(origin).host !== host;
    } catch {
      return true;
    }
  }
  // No Origin: allow only what the browser itself marks as same-origin.
  const site = req.headers.get("sec-fetch-site");
  return site !== null && site !== "same-origin" && site !== "none";
}

/** Security headers for every response. */
export function securityHeaders(isDev: boolean): Record<string, string> {
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const supabaseHost = supabase ? new URL(supabase).host : "*.supabase.co";
  const csp = [
    "default-src 'self'",
    // Next.js injects small inline bootstrap scripts; dev mode also needs eval for fast refresh.
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' https://${supabaseHost} wss://${supabaseHost}${isDev ? " ws:" : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}
