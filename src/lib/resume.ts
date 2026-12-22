import { z } from "zod";
import { isGrounded, numbersAreBacked } from "./grounding";

// A resume rewritten for one job. Same facts, new order and wording.
const line = z.object({ text: z.string().min(1), source: z.string().min(1) });

export const tailoredResumeSchema = z.object({
  name: z.string().min(1),
  contact: z.array(z.string()).default([]),
  summary: z.string().default(""),
  skills: z.array(z.object({ group: z.string(), items: z.array(z.string()) })).default([]),
  experience: z
    .array(z.object({ role: z.string(), org: z.string(), dates: z.string().default(""), bullets: z.array(line) }))
    .default([]),
  projects: z.array(z.object({ name: z.string(), bullets: z.array(line) })).default([]),
  education: z.array(z.string()).default([]),
});
export type TailoredResume = z.infer<typeof tailoredResumeSchema>;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#.%@]/g, "");

/** A short field (name, company, date, email) must appear in the resume as written. */
export const appearsIn = (value: string, resume: string) => {
  const v = norm(value);
  return v.length > 0 && norm(resume).includes(v);
};

const keepLine = (resume: string) => (b: { text: string; source: string }) =>
  isGrounded(b.source, resume) && numbersAreBacked(b.text, b.source);

/**
 * Removes anything the model could have invented: bullets not traced to the
 * resume, skills the resume never mentions, contact details, employers or
 * dates that aren't in it. What's left is the candidate's real record.
 */
export function groundResume(r: TailoredResume, resume: string): TailoredResume {
  const experience = r.experience
    .filter((e) => appearsIn(e.org, resume))
    .map((e) => ({ ...e, dates: appearsIn(e.dates, resume) ? e.dates : "", bullets: e.bullets.filter(keepLine(resume)).slice(0, 5) }))
    .filter((e) => e.bullets.length > 0);

  const projects = r.projects
    .filter((p) => appearsIn(p.name, resume))
    .map((p) => ({ ...p, bullets: p.bullets.filter(keepLine(resume)).slice(0, 3) }))
    .filter((p) => p.bullets.length > 0);

  const skills = r.skills
    .map((g) => ({ ...g, items: g.items.filter((s) => appearsIn(s, resume)) }))
    .filter((g) => g.items.length > 0);

  return {
    name: appearsIn(r.name, resume) ? r.name : "",
    contact: r.contact.filter((c) => appearsIn(c, resume)),
    summary: r.summary,
    skills,
    experience,
    projects,
    education: r.education.filter((e) => isGrounded(e, resume) || appearsIn(e, resume)),
  };
}

export const RESUME_SYSTEM_PROMPT = `You rewrite a resume for one specific job.
Hard rules:
- Use ONLY facts in the resume. Never add skills, tools, employers, titles, dates, numbers or degrees.
- Copy name, contact details, employer names, project names and dates exactly as written in the resume.
- Every bullet's "source" must be copied word for word from the resume line it is based on.
- Reword bullets to lead with what the job description cares about, and order them most relevant first.
- summary: 2-3 sentences for this job, using only facts from the resume, with no numbers that aren't in it.
- skills: only skills the resume lists, grouped, the ones the job asks for first.
- Leave out content that is irrelevant to the job, but never invent replacements.`;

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
        properties: {
          role: { type: "STRING" },
          org: { type: "STRING" },
          dates: { type: "STRING" },
          bullets: {
            type: "ARRAY",
            items: { type: "OBJECT", properties: { text: { type: "STRING" }, source: { type: "STRING" } }, required: ["text", "source"] },
          },
        },
        required: ["role", "org", "bullets"],
      },
    },
    projects: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          bullets: {
            type: "ARRAY",
            items: { type: "OBJECT", properties: { text: { type: "STRING" }, source: { type: "STRING" } }, required: ["text", "source"] },
          },
        },
        required: ["name", "bullets"],
      },
    },
    education: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["name", "contact", "summary", "skills", "experience", "projects", "education"],
};
