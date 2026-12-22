import { appearsIn, groundResume, type TailoredResume } from "./resume";
import { SAMPLE_RESUME } from "./sample";

const base: TailoredResume = {
  name: "Riya Sharma",
  contact: ["riya.sharma@example.com"],
  summary: "Backend intern focused on payments.",
  skills: [{ group: "Backend", items: ["Node.js", "Go", "Kafka"] }],
  experience: [
    {
      role: "Backend Intern",
      org: "PayLane",
      dates: "Jun 2026 - Dec 2026",
      bullets: [
        { text: "Built Node.js payment integrations with idempotent retries", source: "Built payment provider integrations in Node.js with request signing and idempotent retries." },
        { text: "Scaled the system to 5 million users", source: "Scaled the system to 5 million users at PayLane" },
      ],
    },
  ],
  projects: [{ name: "RateGuard", bullets: [{ text: "Rate limiter in Go with Redis and Lua", source: "RateGuard: distributed rate limiter in Go using Redis and Lua scripts." }] }],
  education: ["B.Tech Computer Science, 2027"],
};

describe("groundResume", () => {
  const out = groundResume(base, SAMPLE_RESUME);

  test("keeps the real name, contact, employer and dates", () => {
    expect(out.name).toBe("Riya Sharma");
    expect(out.contact).toEqual(["riya.sharma@example.com"]);
    expect(out.experience[0]).toMatchObject({ org: "PayLane", dates: "Jun 2026 - Dec 2026" });
  });

  test("drops a bullet that can't be traced to the resume", () => {
    expect(out.experience[0].bullets.map((b) => b.text)).not.toContain("Scaled the system to 5 million users");
    expect(out.experience[0].bullets).toHaveLength(1);
  });

  test("drops skills the resume never mentions", () => {
    expect(out.skills[0].items).toEqual(["Node.js", "Go"]);
  });

  test("drops an employer, contact or name that isn't in the resume", () => {
    const fake = groundResume(
      {
        ...base,
        name: "Someone Else",
        contact: ["fake@evil.com"],
        experience: [{ ...base.experience[0], org: "Google" }],
      },
      SAMPLE_RESUME,
    );
    expect(fake.name).toBe("");
    expect(fake.contact).toEqual([]);
    expect(fake.experience).toEqual([]);
  });

  test("blanks invented dates but keeps the job", () => {
    const r = groundResume({ ...base, experience: [{ ...base.experience[0], dates: "2019 - 2024" }] }, SAMPLE_RESUME);
    expect(r.experience[0].dates).toBe("");
  });
});

describe("appearsIn", () => {
  test("ignores case and punctuation", () => {
    expect(appearsIn("node.js", "Skills: Node.js, Go")).toBe(true);
    expect(appearsIn("Kubernetes", "Skills: Node.js, Go")).toBe(false);
    expect(appearsIn("", "anything")).toBe(false);
  });
});
