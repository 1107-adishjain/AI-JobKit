import { SAMPLE_KIT } from "@/lib/sample";

// A tiny in-memory stand-in for the kits/profiles tables, enough to check that the
// cron emails each due kit once, claims before sending, and releases on failure.
type Row = Record<string, unknown>;
const db = vi.hoisted(() => ({ kits: [] as Row[], profiles: [] as Row[] }));
const send = vi.hoisted(() => vi.fn());

function table(name: "kits" | "profiles") {
  const filters: ((r: Row) => boolean)[] = [];
  let patch: Row | null = null;
  const rows = () => db[name].filter((r) => filters.every((f) => f(r)));
  const q = {
    select: () => q,
    eq: (k: string, v: unknown) => (filters.push((r) => r[k] === v), q),
    in: (k: string, vs: unknown[]) => (filters.push((r) => vs.includes(r[k])), q),
    is: (k: string, v: unknown) => (filters.push((r) => (r[k] ?? null) === v), q),
    lte: (k: string, v: string) => (filters.push((r) => typeof r[k] === "string" && (r[k] as string) <= v), q),
    limit: () => q,
    update: (p: Row) => ((patch = p), q),
    maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
    then: (resolve: (v: unknown) => void) => {
      const hit = rows();
      if (patch) hit.forEach((r) => Object.assign(r, patch));
      resolve({ data: hit, error: null });
    },
  };
  return q;
}

vi.mock("@/lib/supabase/server", () => ({ createAdminClient: () => ({ from: table }) }));
vi.mock("@/lib/reminders", async () => {
  const actual = await vi.importActual<typeof import("@/lib/reminders")>("@/lib/reminders");
  return { ...actual, sendEmail: send };
});

const cron = await import("@/app/api/cron/followups/route");
const action = await import("@/app/api/kit-action/route");
const { createActionToken } = await import("@/lib/action-token");

const DAY = 86_400_000;
const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();
const call = (auth = "Bearer cron-secret") => cron.GET(new Request("http://x/api/cron/followups", { headers: { authorization: auth } }));

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "cron-secret");
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://jobkit.test");
  vi.stubEnv("ACTION_LINK_SECRET", "x".repeat(40));
  db.profiles = [{ id: "u1", email: "riya@example.com" }];
  db.kits = [
    { id: "due3", user_id: "u1", status: "sent", sent_at: ago(4), output: SAMPLE_KIT },
    { id: "fresh", user_id: "u1", status: "sent", sent_at: ago(1), output: SAMPLE_KIT },
    { id: "due7", user_id: "u1", status: "followed_up", sent_at: ago(8), output: SAMPLE_KIT },
    { id: "draft", user_id: "u1", status: "draft", sent_at: null, output: SAMPLE_KIT },
    { id: "replied", user_id: "u1", status: "replied", sent_at: ago(10), output: SAMPLE_KIT },
  ];
  send.mockReset().mockResolvedValue(true);
});
afterEach(() => vi.unstubAllEnvs());

describe("GET /api/cron/followups", () => {
  test("refuses calls without the cron secret", async () => {
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call("")).status).toBe(401);
    expect(send).not.toHaveBeenCalled();
  });

  test("emails only the kits whose follow-up is due", async () => {
    const res = await call();
    expect(await res.json()).toEqual({ sent: 2, skipped: 0, failed: 0 });
    const subjects = send.mock.calls.map((c) => c[0].email.subject);
    expect(subjects).toEqual(["Time to follow up with Coinbook (day 3)", "Time to follow up with Coinbook (day 7)"]);
    expect(send.mock.calls[0][0].to).toBe("riya@example.com");
  });

  test("never sends the same reminder twice", async () => {
    await call();
    send.mockClear();
    const res = await call();
    expect(await res.json()).toEqual({ sent: 0, skipped: 0, failed: 0 });
    expect(send).not.toHaveBeenCalled();
  });

  test("releases the claim when sending fails, so the next run retries", async () => {
    send.mockResolvedValue(false);
    expect(await (await call()).json()).toMatchObject({ failed: 2 });
    expect(db.kits.find((k) => k.id === "due3")?.reminder_day3_sent_at).toBeNull();
    send.mockResolvedValue(true);
    expect(await (await call()).json()).toMatchObject({ sent: 2 });
  });
});

describe("POST /api/kit-action", () => {
  const post = (token: string) => {
    const form = new FormData();
    form.append("token", token);
    return action.POST(new Request("http://x/api/kit-action", { method: "POST", body: form }));
  };

  test("a valid link updates the status and shows the done page", async () => {
    const res = await post(createActionToken("due3", "replied"));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("/r/done?status=replied");
    expect(db.kits.find((k) => k.id === "due3")?.status).toBe("replied");
  });

  test("an invalid link changes nothing", async () => {
    const res = await post("forged.token");
    expect(res.headers.get("location")).toContain("/r/invalid");
    expect(db.kits.find((k) => k.id === "due3")?.status).toBe("sent");
  });

  test("an old email can't move a kit backwards", async () => {
    await post(createActionToken("replied", "followed_up"));
    expect(db.kits.find((k) => k.id === "replied")?.status).toBe("replied");
  });
});
