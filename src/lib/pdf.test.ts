import { extractText, getDocumentProxy } from "unpdf";
import { coverLetterPdf, pdfFileName, resumePdf, toWinAnsi } from "./pdf";
import type { TailoredResume } from "./resume";
import { SAMPLE_KIT } from "./sample";

async function textOf(bytes: Uint8Array) {
  const { text, totalPages } = await extractText(await getDocumentProxy(new Uint8Array(bytes)), { mergePages: true });
  return { text, totalPages };
}

const resume: TailoredResume = {
  name: "Riya Sharma",
  contact: ["riya.sharma@example.com", "+91 90000 00000"],
  summary: "Backend intern who builds reliable payment flows — idempotent and well tested.",
  skills: [{ group: "Backend", items: ["Node.js", "Go", "Redis"] }],
  experience: [
    { role: "Backend Intern", org: "PayLane", dates: "Jun 2026 - Dec 2026", bullets: [{ text: "Built payment integrations with idempotent retries", source: "x" }] },
  ],
  projects: [{ name: "RateGuard", tech: "Go, Redis, Lua", bullets: [{ text: "Distributed rate limiter in Go with Redis and Lua", source: "x" }] }],
  education: [{ institution: "IIIT Bhopal", degree: "B.Tech Computer Science", dates: "2023 - 2027", score: "CGPA 8.6/10", details: "Coursework: DSA, OS" }],
  achievements: ["LeetCode (1950+)"],
  leadership: [{ heading: "E-Cell — Tech Lead, IIIT Bhopal", dates: "Dec 2025 – Present", bullets: ["Led the event registration platform."] }],
};

describe("resumePdf", () => {
  test("produces a real PDF with every section as selectable text", async () => {
    const { text } = await textOf(await resumePdf(resume));
    for (const s of ["Riya Sharma", "SUMMARY", "TECHNICAL SKILLS", "EXPERIENCE", "Backend Intern", "PayLane", "Jun 2026 - Dec 2026", "RateGuard", "Go, Redis, Lua", "EDUCATION", "IIIT Bhopal", "CGPA 8.6/10", "ACHIEVEMENTS", "LeetCode (1950+)", "LEADERSHIP", "Tech Lead", "Dec 2025 - Present"]) {
      expect(text).toContain(s);
    }
  });

  test("flows onto a second page when the content is long", async () => {
    const long = { ...resume, experience: Array.from({ length: 30 }, () => resume.experience[0]) };
    const { totalPages } = await textOf(await resumePdf(long));
    expect(totalPages).toBeGreaterThan(1);
  });

  test("skips empty sections", async () => {
    const { text } = await textOf(await resumePdf({ ...resume, summary: "", projects: [], achievements: [] }));
    expect(text).not.toContain("SUMMARY");
    expect(text).not.toContain("PROJECTS");
    expect(text).not.toContain("ACHIEVEMENTS");
  });
});

describe("coverLetterPdf", () => {
  test("renders the letter with the candidate's header", async () => {
    const { text } = await textOf(await coverLetterPdf(SAMPLE_KIT.coverLetter, { name: "Riya Sharma", contact: ["riya@example.com"] }));
    expect(text).toContain("Riya Sharma");
    expect(text).toContain("Dear Coinbook team");
  });

  test("works without a header", async () => {
    const { text } = await textOf(await coverLetterPdf("Dear team,\n\nThanks."));
    expect(text).toContain("Dear team");
  });
});

describe("helpers", () => {
  test("toWinAnsi maps smart punctuation and drops characters standard fonts can't draw", () => {
    expect(toWinAnsi("“Hi” — it’s ₹99 → done 🚀")).toBe('"Hi" - it\'s Rs 99  done ');
  });

  test("pdfFileName builds a safe file name", () => {
    expect(pdfFileName(["Riya Sharma", "Coinbook (India)"], "Resume")).toBe("Riya_Sharma_Coinbook_India_Resume.pdf");
    expect(pdfFileName(["", "Coinbook"], "Cover_Letter")).toBe("Coinbook_Cover_Letter.pdf");
  });
});
