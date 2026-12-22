import { SAMPLE_KIT, SAMPLE_RESUME } from "@/lib/sample";

// Pro gating and caching for the tailored resume and the PDF downloads.
const state = vi.hoisted(() => ({
  user: { id: "user-1" } as { id: string } | null,
  isPro: true,
  kit: null as Record<string, unknown> | null,
  saved: [] as unknown[],
  generate: vi.fn(),
}));

const TAILORED = {
  name: "Riya Sharma",
  contact: ["riya.sharma@example.com"],
  summary: "Backend intern.",
  skills: [],
  experience: [{ role: "Backend Intern", org: "PayLane", dates: "", bullets: [{ text: "Built integrations", source: "Built payment provider integrations" }] }],
  projects: [],
  education: [],
};

function query(table: string) {
  const chain = {
    select: () => chain,
    eq: () => chain,
    maybeSingle: async () =>
      table === "profiles"
        ? { data: { credits: 3, is_pro: state.isPro }, error: null }
        : { data: state.kit, error: null },
  };
  return chain;
}

vi.mock("@/lib/supabase/server", () => ({
  createUserClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    from: (t: string) => query(t),
  }),
  createAdminClient: () => ({
    from: () => ({
      update: (v: unknown) => {
        state.saved.push(v);
        return { eq: () => ({ eq: async () => ({ error: null }) }) };
      },
    }),
  }),
}));
vi.mock("@/lib/resume-generator", () => ({ generateTailoredResume: state.generate }));

const tailoredRoute = await import("@/app/api/kit/[id]/tailored-resume/route");
const pdfRoute = await import("@/app/api/kit/[id]/pdf/[doc]/route");

const params = (id = "kit-1") => ({ params: Promise.resolve({ id }) });
const pdfParams = (doc: string) => ({ params: Promise.resolve({ id: "kit-1", doc }) });
const post = (body: unknown) => new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
  state.user = { id: "user-1" };
  state.isPro = true;
  state.kit = { id: "kit-1", job_description: "Backend intern, Node.js", tailored_resume: null, output: SAMPLE_KIT };
  state.saved = [];
  state.generate.mockReset().mockResolvedValue(TAILORED);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/kit/[id]/tailored-resume", () => {
  test("403 NOT_PRO for a free user, and the model is never called", async () => {
    state.isPro = false;
    const res = await tailoredRoute.POST(post({ resume: SAMPLE_RESUME }), params());
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe("NOT_PRO");
    expect(state.generate).not.toHaveBeenCalled();
  });

  test("404 for a kit the user doesn't own", async () => {
    state.kit = null;
    expect((await tailoredRoute.POST(post({ resume: SAMPLE_RESUME }), params())).status).toBe(404);
  });

  test("generates, saves and returns the tailored resume", async () => {
    const res = await tailoredRoute.POST(post({ resume: SAMPLE_RESUME }), params());
    expect(res.status).toBe(200);
    expect((await res.json()).resume.name).toBe("Riya Sharma");
    expect(state.saved).toEqual([{ tailored_resume: TAILORED }]);
  });

  test("returns the cached resume without calling the model again", async () => {
    state.kit = { ...state.kit, tailored_resume: TAILORED };
    const res = await tailoredRoute.POST(post({}), params());
    expect(res.status).toBe(200);
    expect(state.generate).not.toHaveBeenCalled();
  });

  test("asks for the resume again when this device doesn't have it", async () => {
    const res = await tailoredRoute.POST(post({ resume: "" }), params());
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe("NEED_RESUME");
  });
});

describe("GET /api/kit/[id]/pdf/[doc]", () => {
  test("403 for a free user", async () => {
    state.isPro = false;
    expect((await pdfRoute.GET(new Request("http://x"), pdfParams("resume"))).status).toBe(403);
  });

  test("409 for the resume PDF before the tailored resume exists", async () => {
    expect((await pdfRoute.GET(new Request("http://x"), pdfParams("resume"))).status).toBe(409);
  });

  test("serves the resume PDF as a named download", async () => {
    state.kit = { ...state.kit, tailored_resume: TAILORED };
    const res = await pdfRoute.GET(new Request("http://x"), pdfParams("resume"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain("Riya_Sharma_Coinbook_Resume.pdf");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe("%PDF-");
  });

  test("serves the cover letter PDF even before a tailored resume", async () => {
    const res = await pdfRoute.GET(new Request("http://x"), pdfParams("cover-letter"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain("Coinbook_Cover_Letter.pdf");
  });

  test("404 for an unknown document type", async () => {
    expect((await pdfRoute.GET(new Request("http://x"), pdfParams("passwords"))).status).toBe(404);
  });
});
