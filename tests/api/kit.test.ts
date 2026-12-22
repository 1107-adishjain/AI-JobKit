import { SAMPLE_JD, SAMPLE_KIT, SAMPLE_RESUME } from "@/lib/sample";

// Supabase and Gemini are mocked: these tests check the route's own rules
// (auth, validation, credit taken before the model call, refund on failure).
const state = vi.hoisted(() => ({
  user: { id: "user-1" } as { id: string } | null,
  remaining: 2 as number | null,
  rpcCalls: [] as string[],
  inserted: [] as unknown[],
  generate: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createUserClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    from: () => ({
      insert: (row: unknown) => {
        state.inserted.push(row);
        return { select: () => ({ single: async () => ({ data: { id: "kit-1" }, error: null }) }) };
      },
    }),
  }),
  createAdminClient: () => ({
    rpc: async (fn: string) => {
      state.rpcCalls.push(fn);
      return fn === "consume_credit" ? { data: state.remaining, error: null } : { data: null, error: null };
    },
  }),
}));

vi.mock("@/lib/gemini", async () => {
  const ai = await vi.importActual<typeof import("@/lib/ai")>("@/lib/ai");
  return { ...ai, generateKit: state.generate };
});

const { POST } = await import("@/app/api/kit/route");
const { ModelUnavailableError } = await import("@/lib/ai");

const req = (body: unknown) =>
  new Request("http://localhost/api/kit", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
const valid = { resume: SAMPLE_RESUME, jobDescription: SAMPLE_JD };

beforeEach(() => {
  state.user = { id: "user-1" };
  state.remaining = 2;
  state.rpcCalls = [];
  state.inserted = [];
  state.generate.mockReset().mockResolvedValue(SAMPLE_KIT);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/kit", () => {
  test("401 when signed out, and no credit is touched", async () => {
    state.user = null;
    const res = await POST(req(valid));
    expect(res.status).toBe(401);
    expect(state.rpcCalls).toEqual([]);
  });

  test("400 on input that is too short, before taking a credit", async () => {
    const res = await POST(req({ resume: "short", jobDescription: "short" }));
    expect(res.status).toBe(400);
    expect(state.rpcCalls).toEqual([]);
  });

  test("402 when the user has no credits left, and the model is never called", async () => {
    state.remaining = null;
    const res = await POST(req(valid));
    expect(res.status).toBe(402);
    expect((await res.json()).code).toBe("NO_CREDITS");
    expect(state.generate).not.toHaveBeenCalled();
  });

  test("success: takes one credit, saves the kit, returns the balance", async () => {
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ kitId: "kit-1", credits: 2 });
    expect(state.rpcCalls).toEqual(["consume_credit"]);
    expect(state.inserted).toHaveLength(1);
  });

  test("refunds the credit when generation fails", async () => {
    state.generate.mockRejectedValue(new Error("boom"));
    const res = await POST(req(valid));
    expect(res.status).toBe(502);
    expect(state.rpcCalls).toEqual(["consume_credit", "refund_credit"]);
  });

  test("tells the user the AI is busy on an overload, and refunds", async () => {
    state.generate.mockRejectedValue(new ModelUnavailableError("503"));
    const res = await POST(req(valid));
    expect((await res.json()).error).toMatch(/busy/);
    expect(state.rpcCalls).toContain("refund_credit");
  });
});
