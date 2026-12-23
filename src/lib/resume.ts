import { z } from "zod";
import { isGrounded, numbersAreBacked } from "./grounding";

// A resume rewritten for one job. Same facts, new order and wording.
const line = z.object({ text: z.string().min(1), source: z.string().min(1) });

// Education used to be a plain string; old cached resumes still parse.
const educationEntry = z.union([
  z.object({
    institution: z.string(),
    degree: z.string().default(""),
    dates: z.string().default(""),
    score: z.string().default(""),
    details: z.string().default(""),
  }),
  z.string().transform((s) => ({ institution: s, degree: "", dates: "", score: "", details: "" })),
]);

export const tailoredResumeSchema = z.object({
  name: z.string().min(1),
  contact: z.array(z.string()).default([]),
  summary: z.string().default(""),
  skills: z.array(z.object({ group: z.string(), items: z.array(z.string()) })).default([]),
  experience: z
    .array(z.object({ role: z.string(), org: z.string(), dates: z.string().default(""), bullets: z.array(line) }))
    .default([]),
  projects: z.array(z.object({ name: z.string(), tech: z.string().default(""), bullets: z.array(line) })).default([]),
  education: z.array(educationEntry).default([]),
  achievements: z.array(z.string()).default([]),
  // Copied from the resume's Leadership / Positions of responsibility section, not written by the model.
  leadership: z
    .array(z.object({ heading: z.string(), dates: z.string().default(""), bullets: z.array(z.string()).default([]) }))
    .default([]),
});
export type TailoredResume = z.infer<typeof tailoredResumeSchema>;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#.%@]/g, "");

/** A short field (name, company, date, email) must appear in the resume as written. */
export const appearsIn = (value: string, resume: string) => {
  const v = norm(value);
  return v.length > 0 && norm(resume).includes(v);
};

/** A contact entry is useful only if it carries the actual detail: an email, a phone number or a URL. */
const isUsableContact = (c: string) => /@|\d{6,}|https?:\/\/|www\.|\.(com|in|dev|io|me|app)\b/i.test(c.replace(/[\s-]/g, ""));

const keepLine = (resume: string) => (b: { text: string; source: string }) =>
  isGrounded(b.source, resume) && numbersAreBacked(b.text, b.source);

/**
 * Removes anything the model could have invented: bullets not traced to the
 * resume, skills or tools the resume never mentions, contact details, employers,
 * dates, scores or achievements that aren't in it. What's left is the real record.
 */
export function groundResume(r: TailoredResume, resume: string): TailoredResume {
  const experience = r.experience
    .filter((e) => appearsIn(e.org, resume))
    .map((e) => ({ ...e, dates: appearsIn(e.dates, resume) ? e.dates : "", bullets: e.bullets.filter(keepLine(resume)).slice(0, 6) }))
    .filter((e) => e.bullets.length > 0);

  const projects = r.projects
    .filter((p) => appearsIn(p.name, resume))
    .map((p) => ({
      ...p,
      tech: p.tech
        .split(/\s*[,|]\s*/)
        .filter((t) => t && appearsIn(t, resume))
        .join(", "),
      bullets: p.bullets.filter(keepLine(resume)).slice(0, 4),
    }))
    .filter((p) => p.bullets.length > 0);

  const skills = r.skills
    .map((g) => ({ ...g, items: g.items.filter((s) => appearsIn(s, resume)) }))
    .filter((g) => g.items.length > 0);

  const education = r.education
    .filter((e) => appearsIn(e.institution, resume))
    .map((e) => ({
      institution: e.institution,
      degree: appearsIn(e.degree, resume) ? e.degree : "",
      dates: appearsIn(e.dates, resume) ? e.dates : "",
      score: appearsIn(e.score, resume) ? e.score : "",
      details: e.details && isGrounded(e.details, resume) ? e.details : "",
    }));

  return {
    name: appearsIn(r.name, resume) ? r.name : "",
    contact: r.contact.filter((c) => appearsIn(c, resume) && isUsableContact(c)),
    summary: r.summary,
    skills,
    experience,
    projects,
    education,
    achievements: r.achievements.filter((a) => isGrounded(a, resume) && numbersAreBacked(a, resume)).slice(0, 4),
    leadership: [],
  };
}

export const RESUME_SYSTEM_PROMPT = `You rewrite a resume for one specific job.

Hard rules:
- Use ONLY facts in the resume. Never add skills, tools, employers, titles, dates, numbers, scores or degrees.
- Copy name, contact details, employer names, project names, dates, CGPA and institution exactly as written.
- Every bullet's "source" must be copied word for word from the resume bullet it is based on.

What to produce:
- summary: 2-3 sentences in the implied first person used on resumes: no name, no "I", no "he/she/they"
  (e.g. "Backend engineer who shipped ..."). Lead with the most relevant experience for this job, name the tools the
  job asks for that the resume shows, and one concrete result. Only facts from the resume. No filler such as
  "eager to learn", "problem-solving mindset", "passionate".
- experience: EVERY role in the resume. For each role keep EVERY bullet (up to 6), reworded so the part this job cares
  about comes first, and ordered most relevant first. Keep each bullet's numbers and results.
- projects: every project in the resume, with "tech" = its tech stack as written, and 2-4 bullets each.
- skills: the resume's skills, grouped as in the resume, the groups and items this job asks for first.
- education: each entry with institution, degree, dates, score (e.g. CGPA) and details (e.g. relevant coursework).
- achievements: each achievement line from the resume, copied in full, word for word. Never shorten or summarise.
- contact: email, phone and any full URLs from the resume. Skip bare labels like "GitHub profile".`;

const lineSchema = { type: "OBJECT", properties: { text: { type: "STRING" }, source: { type: "STRING" } }, required: ["text", "source"] };

export const RESUME_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    contact: { type: "ARRAY", items: { type: "STRING" } },
    summary: { type: "STRING" },
    skills: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { group: { type: "STRING" }, items: { type: "ARRAY", items: { type: "STRING" } } }, required: ["group", "items"] },
    },
    experience: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { role: { type: "STRING" }, org: { type: "STRING" }, dates: { type: "STRING" }, bullets: { type: "ARRAY", items: lineSchema } },
        required: ["role", "org", "bullets"],
      },
    },
    projects: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { name: { type: "STRING" }, tech: { type: "STRING" }, bullets: { type: "ARRAY", items: lineSchema } },
        required: ["name", "bullets"],
      },
    },
    education: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          institution: { type: "STRING" },
          degree: { type: "STRING" },
          dates: { type: "STRING" },
          score: { type: "STRING" },
          details: { type: "STRING" },
        },
        required: ["institution"],
      },
    },
    achievements: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["name", "contact", "summary", "skills", "experience", "projects", "education", "achievements"],
};
