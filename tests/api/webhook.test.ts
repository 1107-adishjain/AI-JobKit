import Stripe from "stripe";
import { PACKS } from "@/lib/plans";

// The webhook is the only place credits are added. These tests sign real
// Stripe payloads with a test secret and check every guard.
const SECRET = "whsec_test_secret_for_unit_tests";
const grants = vi.hoisted(() => ({ calls: [] as Record<string, unknown>[], error: null as unknown }));

vi.mock("@/lib/supabase/server", () => ({
  createAdminClient: () => ({
    rpc: async (fn: string, args: Record<string, unknown>) => {
      grants.calls.push({ fn, ...args });
      return { data: true, error: grants.error };
    },
  }),
}));

const { POST } = await import("@/app/api/stripe/webhook/route");
const stripe = new Stripe("sk_test_dummy");

function event(session: Partial<Stripe.Checkout.Session>, type = "checkout.session.completed") {
  return JSON.stringify({
    id: "evt_1",
    object: "event",
    type,
    data: {
      object: {
        id: "cs_test_1",
        object: "checkout.session",
        payment_status: "paid",
        amount_total: PACKS.starter.amount,
        currency: "inr",
        metadata: { userId: "user-1", pack: "starter", credits: "20" },
        ...session,
      },
    },
  });
}

function signed(payload: string, secret = SECRET) {
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return new Request("http://localhost/api/stripe/webhook", { method: "POST", body: payload, headers: { "stripe-signature": header } });
}

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_dummy");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  grants.calls = [];
  grants.error = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/stripe/webhook", () => {
  test("adds the pack's credits for a paid, correctly priced session", async () => {
    const res = await POST(signed(event({})));
    expect(res.status).toBe(200);
    expect(grants.calls).toEqual([
      { fn: "grant_purchase", p_session: "cs_test_1", p_user: "user-1", p_credits: 20, p_amount: 9900, p_currency: "inr" },
    ]);
  });

  test("rejects a forged event signed with the wrong secret", async () => {
    const res = await POST(signed(event({}), "whsec_attacker"));
    expect(res.status).toBe(400);
    expect(grants.calls).toEqual([]);
  });

  test("rejects a request with no signature", async () => {
    const res = await POST(new Request("http://localhost/api/stripe/webhook", { method: "POST", body: event({}) }));
    expect(res.status).toBe(400);
  });

  test("ignores an unpaid session", async () => {
    await POST(signed(event({ payment_status: "unpaid" })));
    expect(grants.calls).toEqual([]);
  });

  test("takes credits from our pack table, not from metadata", async () => {
    await POST(signed(event({ metadata: { userId: "user-1", pack: "starter", credits: "9999" } })));
    expect(grants.calls[0]).toMatchObject({ p_credits: 20 });
  });

  test("adds nothing when the paid amount doesn't match the pack", async () => {
    await POST(signed(event({ amount_total: 100 })));
    expect(grants.calls).toEqual([]);
  });

  test("ignores unknown packs and other event types", async () => {
    await POST(signed(event({ metadata: { userId: "user-1", pack: "free-forever" } })));
    await POST(signed(event({}, "payment_intent.created")));
    expect(grants.calls).toEqual([]);
  });

  test("returns 500 so Stripe retries when the database write fails", async () => {
    grants.error = { message: "db down" };
    const res = await POST(signed(event({})));
    expect(res.status).toBe(500);
  });
});
