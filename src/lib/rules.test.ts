import { enforceRules, inventedNumbers, kitProse } from "./rules";
import { SAMPLE_JD, SAMPLE_KIT, SAMPLE_RESUME } from "./sample";
import type { Kit } from "./kit";

const kit = (over: Partial<Kit> = {}): Kit => ({ ...SAMPLE_KIT, ...over });

describe("enforceRules", () => {
  test("keeps bullets traced to the resume", () => {
    expect(enforceRules(kit(), SAMPLE_RESUME).bullets).toHaveLength(SAMPLE_KIT.bullets.length);
  });

  test("drops a bullet whose source is not in the resume", () => {
    const out = enforceRules(
      kit({ bullets: [...SAMPLE_KIT.bullets, { text: "Led a 10-person team", source: "Led a 10-person platform team at Google" }] }),
      SAMPLE_RESUME,
    );
    expect(out.bullets.map((b) => b.text)).not.toContain("Led a 10-person team");
  });

  test("drops a bullet that adds a number its source doesn't have", () => {
    const out = enforceRules(
      kit({ bullets: [{ text: "Wrote 400 unit tests", source: "Wrote 40+ unit tests for the settlement service using Jest." }] }),
      SAMPLE_RESUME,
    );
    expect(out.bullets).toHaveLength(0);
  });

  test("returns zero bullets instead of failing for an unrelated resume", () => {
    expect(enforceRules(kit(), "Sales associate. Handled walk-in customers and billing.").bullets).toEqual([]);
  });

  test("trims long skill lists and caps bullets at 6", () => {
    const many = Array.from({ length: 30 }, (_, i) => `skill${i}`);
    const bullets = Array.from({ length: 9 }, () => SAMPLE_KIT.bullets[0]);
    const out = enforceRules(kit({ matchedSkills: many, missingSkills: many, bullets }), SAMPLE_RESUME);
    expect(out.matchedSkills).toHaveLength(15);
    expect(out.missingSkills).toHaveLength(10);
    expect(out.bullets).toHaveLength(6);
  });

  test("cuts a LinkedIn note over 300 characters at a word boundary", () => {
    const out = enforceRules(kit({ linkedinNote: "word ".repeat(100) }), SAMPLE_RESUME);
    expect(out.linkedinNote.length).toBeLessThanOrEqual(300);
    expect(out.linkedinNote.endsWith("word")).toBe(true);
  });

  test("keeps only the first two follow-ups when the model sends more", () => {
    const extra = [...SAMPLE_KIT.followUps, { day: 14, subject: "Re", body: "One more" }];
    const out = enforceRules(kit({ followUps: extra }), SAMPLE_RESUME);
    expect(out.followUps).toHaveLength(2);
    expect(out.followUps.map((f) => f.day)).toEqual([3, 7]);
  });

  test("forces follow-up days to 3 and 7", () => {
    const out = enforceRules(kit({ followUps: SAMPLE_KIT.followUps.map((f) => ({ ...f, day: 99 })) }), SAMPLE_RESUME);
    expect(out.followUps.map((f) => f.day)).toEqual([3, 7]);
  });
});

describe("inventedNumbers", () => {
  const sources = `${SAMPLE_RESUME}\n${SAMPLE_JD}`;

  test("the sample kit uses no invented numbers", () => {
    expect(inventedNumbers(kitProse(SAMPLE_KIT), sources)).toEqual([]);
  });

  test("catches a number that is in neither document", () => {
    expect(inventedNumbers("I cut latency by 82% and served 3 million users", sources)).toEqual(["82", "3"]);
  });

  test("allows call durations, which are asks and not claims", () => {
    expect(inventedNumbers("Could we do a 15-minute call or a 20 min chat?", sources)).toEqual([]);
  });

  test("allows numbers that appear in the job description", () => {
    expect(inventedNumbers("I'm available for the 6-month internship", sources)).toEqual([]);
  });
});
