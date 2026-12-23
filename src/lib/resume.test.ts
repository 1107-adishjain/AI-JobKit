import { appearsIn, groundResume, tailoredResumeSchema, type TailoredResume } from "./resume";
import { SAMPLE_RESUME } from "./sample";

const RESUME = `${SAMPLE_RESUME}
Coding profiles: LeetCode (1950+), CodeChef 3-star
Relevant coursework: Data Structures, Operating Systems`;

const base: TailoredResume = {
  name: "Riya Sharma",
  contact: ["riya.sharma@example.com", "GitHub profile"],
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
  projects: [
    {
      name: "RateGuard",
      tech: "Go, Redis, Lua, Kubernetes",
      bullets: [{ text: "Rate limiter in Go with Redis and Lua", source: "RateGuard: distributed rate limiter in Go using Redis and Lua scripts." }],
    },
  ],
  education: [{ institution: "B.Tech Computer Science", degree: "", dates: "2027", score: "CGPA 9.9", details: "Relevant coursework: Data Structures, Operating Systems" }],
  achievements: ["LeetCode (1950+)", "Google Code Jam finalist"],
  leadership: [],
};

describe("groundResume", () => {
  const out = groundResume(base, RESUME);

  test("keeps the real name, email, employer and dates", () => {
    expect(out.name).toBe("Riya Sharma");
    expect(out.experience[0]).toMatchObject({ org: "PayLane", dates: "Jun 2026 - Dec 2026" });
  });

  test("drops bare contact labels that carry no detail", () => {
    expect(out.contact).toEqual(["riya.sharma@example.com"]);
  });

  test("drops a bullet that can't be traced to the resume", () => {
    expect(out.experience[0].bullets.map((b) => b.text)).not.toContain("Scaled the system to 5 million users");
    expect(out.experience[0].bullets).toHaveLength(1);
  });

  test("keeps only skills and project tech the resume mentions", () => {
    expect(out.skills[0].items).toEqual(["Node.js", "Go"]);
    expect(out.projects[0].tech).toBe("Go, Redis, Lua");
  });

  test("keeps real achievements and drops invented ones", () => {
    expect(out.achievements).toEqual(["LeetCode (1950+)"]);
  });

  test("drops an invented score but keeps grounded education details", () => {
    expect(out.education[0].score).toBe("");
    expect(out.education[0].details).toBe("Relevant coursework: Data Structures, Operating Systems");
  });

  test("drops an employer, contact or name that isn't in the resume", () => {
    const fake = groundResume(
      { ...base, name: "Someone Else", contact: ["fake@evil.com"], experience: [{ ...base.experience[0], org: "Google" }] },
      RESUME,
    );
    expect(fake.name).toBe("");
    expect(fake.contact).toEqual([]);
    expect(fake.experience).toEqual([]);
  });

  test("blanks invented dates but keeps the job", () => {
    const r = groundResume({ ...base, experience: [{ ...base.experience[0], dates: "2019 - 2024" }] }, RESUME);
    expect(r.experience[0].dates).toBe("");
  });
});

describe("tailoredResumeSchema", () => {
  test("still reads resumes cached before education had fields", () => {
    const old = tailoredResumeSchema.parse({ name: "Riya", experience: [], projects: [{ name: "X", bullets: [] }], education: ["B.Tech, 2027"] });
    expect(old.education[0]).toMatchObject({ institution: "B.Tech, 2027", degree: "" });
    expect(old.projects[0].tech).toBe("");
    expect(old.achievements).toEqual([]);
  });
});

describe("appearsIn", () => {
  test("ignores case and punctuation", () => {
    expect(appearsIn("node.js", "Skills: Node.js, Go")).toBe(true);
    expect(appearsIn("Kubernetes", "Skills: Node.js, Go")).toBe(false);
    expect(appearsIn("", "anything")).toBe(false);
  });
});
