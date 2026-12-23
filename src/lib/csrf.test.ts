import { isCrossSiteWrite, securityHeaders } from "./csrf";

const req = (method: string, path: string, headers: Record<string, string> = {}) => ({
  method,
  url: `http://localhost:3000${path}`,
  headers: new Headers({ host: "localhost:3000", ...headers }),
});

describe("isCrossSiteWrite", () => {
  test("allows a POST from our own origin", () => {
    expect(isCrossSiteWrite(req("POST", "/api/kit", { origin: "http://localhost:3000" }))).toBe(false);
  });

  test("blocks a POST from another site", () => {
    expect(isCrossSiteWrite(req("POST", "/api/kit", { origin: "https://evil.example" }))).toBe(true);
    expect(isCrossSiteWrite(req("POST", "/api/checkout", { "sec-fetch-site": "cross-site" }))).toBe(true);
  });

  test("trusts the forwarded host behind a proxy", () => {
    expect(isCrossSiteWrite(req("POST", "/api/kit", { origin: "https://jobkit.app", "x-forwarded-host": "jobkit.app" }))).toBe(false);
  });

  test("ignores reads, pages and server-to-server routes", () => {
    expect(isCrossSiteWrite(req("GET", "/api/kit/1/pdf/resume", { origin: "https://evil.example" }))).toBe(false);
    expect(isCrossSiteWrite(req("POST", "/tracker", { origin: "https://evil.example" }))).toBe(false);
    expect(isCrossSiteWrite(req("POST", "/api/stripe/webhook", { origin: "https://stripe.com" }))).toBe(false);
    expect(isCrossSiteWrite(req("GET", "/api/cron/followups"))).toBe(false);
  });

  test("allows a same-origin request without an Origin header", () => {
    expect(isCrossSiteWrite(req("POST", "/api/kit", { "sec-fetch-site": "same-origin" }))).toBe(false);
  });
});

describe("securityHeaders", () => {
  test("sets clickjacking, sniffing and CSP protections", () => {
    const h = securityHeaders(false);
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(h["Content-Security-Policy"]).not.toContain("unsafe-eval");
  });
});
