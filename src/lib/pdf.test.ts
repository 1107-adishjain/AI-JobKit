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
  projects: [{ name: "RateGuard", bullets: [{ text: "Distributed rate limiter in Go with Redis and Lua", source: "x" }] }],
  education: ["B.Tech Computer Science, 2027"],
};

describe("resumePdf", () => {
  test("produces a real PDF with every section as selectable text", async () => {
    const { text } = await textOf(await resumePdf(resume));
    for (const s of ["Riya Sharma", "SUMMARY", "SKILLS", "EXPERIENCE", "Backend Intern, PayLane", "RateGuard", "EDUCATION"]) {
      expect(text).toContain(s);
    }
  });

  test("flows onto a second page when the content is long", async () => {
    const long = { ...resume, experience: Array.from({ length: 30 }, () => resume.experience[0]) };
    const { totalPages } = await textOf(await resumePdf(long));
    expect(totalPages).toBeGreaterThan(1);
  });

  test("skips empty sections", async () => {
    const { text } = await textOf(await resumePdf({ ...resume, summary: "", projects: [] }));
    expect(text).not.toContain("SUMMARY");
    expect(text).not.toContain("PROJECTS");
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
