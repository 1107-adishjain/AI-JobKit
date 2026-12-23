import { bulletsOf, entriesOf, extractExtras, splitSections } from "./resume-sections";

// Shaped like a real PDF-extracted resume: wrapped lines, en dashes, bullets.
const RESUME = `Riya Sharma
riya@example.com
Projects
RateGuard
• Built a rate limiter in Go.
Leadership
E-Cell — Tech Lead, IIIT Bhopal Dec 2025 – Present
• Led end-to-end development of the event registration platform, managing a cross-functional
technical team to deliver 3+ major institute-level events.
Training & Placement Coordinator — IIIT Bhopal Jun 2025 – Jun 2026
• Sourced outreach targets for 100+ HR professionals.
Achievements
• Competitive Programming: LeetCode Knight (Top 3.5% globally, 1950+ rating), peaked 354th and
584th in CodeChef Starters, and solved 900+ problems.
• Open Source: Contributed to KubeArmor (3 PRs, 2 accepted).
`;

describe("resume sections", () => {
  test("splits on section headings", () => {
    expect([...splitSections(RESUME).keys()]).toEqual(["projects", "leadership", "achievements"]);
  });

  test("joins wrapped bullet lines back together, word for word", () => {
    const a = bulletsOf(splitSections(RESUME).get("achievements")!);
    expect(a).toEqual([
      "Competitive Programming: LeetCode Knight (Top 3.5% globally, 1950+ rating), peaked 354th and 584th in CodeChef Starters, and solved 900+ problems.",
      "Open Source: Contributed to KubeArmor (3 PRs, 2 accepted).",
    ]);
  });

  test("reads leadership entries with their dates and bullets", () => {
    const l = entriesOf(splitSections(RESUME).get("leadership")!);
    expect(l).toEqual([
      {
        heading: "E-Cell — Tech Lead, IIIT Bhopal",
        dates: "Dec 2025 – Present",
        bullets: ["Led end-to-end development of the event registration platform, managing a cross-functional technical team to deliver 3+ major institute-level events."],
      },
      { heading: "Training & Placement Coordinator — IIIT Bhopal", dates: "Jun 2025 – Jun 2026", bullets: ["Sourced outreach targets for 100+ HR professionals."] },
    ]);
  });

  test("extractExtras returns both, and nothing for a resume without them", () => {
    const x = extractExtras(RESUME);
    expect(x.achievements).toHaveLength(2);
    expect(x.leadership).toHaveLength(2);
    expect(extractExtras("Jane\nExperience\n• Did things.")).toEqual({ achievements: [], leadership: [] });
  });
});
