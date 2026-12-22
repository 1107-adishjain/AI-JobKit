import { createActionToken, verifyActionToken } from "./action-token";

beforeEach(() => vi.stubEnv("ACTION_LINK_SECRET", "x".repeat(40)));
afterEach(() => vi.unstubAllEnvs());

describe("action tokens", () => {
  test("a fresh token verifies to its kit and action", () => {
    expect(verifyActionToken(createActionToken("kit-1", "replied"))).toEqual({ kitId: "kit-1", action: "replied" });
  });

  test("a tampered token is rejected", () => {
    const [body, mac] = createActionToken("kit-1", "replied").split(".");
    const forged = Buffer.from(JSON.stringify({ k: "someone-elses-kit", a: "replied", e: Date.now() + 1e9 })).toString("base64url");
    expect(verifyActionToken(`${forged}.${mac}`)).toBeNull();
    expect(verifyActionToken(`${body}.${mac}x`)).toBeNull();
  });

  test("an expired token is rejected", () => {
    const token = createActionToken("kit-1", "replied", 14, Date.now() - 15 * 86_400_000);
    expect(verifyActionToken(token)).toBeNull();
  });

  test("a token signed with another secret is rejected", () => {
    const token = createActionToken("kit-1", "replied");
    vi.stubEnv("ACTION_LINK_SECRET", "y".repeat(40));
    expect(verifyActionToken(token)).toBeNull();
  });

  test("garbage is rejected without throwing", () => {
    expect(verifyActionToken("not-a-token")).toBeNull();
    expect(verifyActionToken("")).toBeNull();
  });

  test("refuses to run with a weak secret", () => {
    vi.stubEnv("ACTION_LINK_SECRET", "short");
    expect(() => createActionToken("kit-1", "replied")).toThrow("ACTION_LINK_SECRET");
  });
});
