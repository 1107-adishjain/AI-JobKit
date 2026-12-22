import { kitInputSchema, kitSchema } from "./kit";
import { SAMPLE_KIT } from "./sample";

describe("kitInputSchema", () => {
  test("rejects a resume that is too short", () => {
    const r = kitInputSchema.safeParse({ resume: "short", jobDescription: "x".repeat(200) });
    expect(r.success).toBe(false);
  });

  test("rejects input over the size cap", () => {
    const r = kitInputSchema.safeParse({ resume: "x".repeat(15001), jobDescription: "x".repeat(200) });
    expect(r.success).toBe(false);
  });

  test("accepts a full resume and job description", () => {
    const r = kitInputSchema.safeParse({ resume: "x".repeat(300), jobDescription: "x".repeat(200) });
    expect(r.success).toBe(true);
  });
});

describe("kitSchema", () => {
  test("rounds and clamps a decimal score", () => {
    expect(kitSchema.parse({ ...SAMPLE_KIT, matchScore: 84.6 }).matchScore).toBe(85);
    expect(kitSchema.parse({ ...SAMPLE_KIT, matchScore: 140 }).matchScore).toBe(100);
  });

  test("accepts three follow-ups but not one", () => {
    const f = SAMPLE_KIT.followUps;
    expect(kitSchema.safeParse({ ...SAMPLE_KIT, followUps: [...f, f[0]] }).success).toBe(true);
    expect(kitSchema.safeParse({ ...SAMPLE_KIT, followUps: [f[0]] }).success).toBe(false);
  });

  test("still reads kits saved before the referral and why-company fields existed", () => {
    const old: Record<string, unknown> = { ...SAMPLE_KIT };
    delete old.referralNote;
    delete old.whyCompany;
    const parsed = kitSchema.parse(old);
    expect(parsed.referralNote).toBe("");
    expect(parsed.whyCompany).toBe("");
  });
});
