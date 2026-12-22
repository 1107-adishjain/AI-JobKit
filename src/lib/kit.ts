import { z } from "zod";

// What the user sends. The limits stop huge pastes from blowing up the model bill.
export const kitInputSchema = z.object({
  resume: z.string().trim().min(200, "Paste your full resume (at least 200 characters).").max(15000),
  jobDescription: z.string().trim().min(100, "Paste the full job description (at least 100 characters).").max(15000),
});
export type KitInput = z.infer<typeof kitInputSchema>;

// Every claim must point back to the resume line it came from.
const groundedLine = z.object({
  text: z.string().min(1),
  source: z.string().min(1),
});

export const kitSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  matchScore: z.number().transform((n) => Math.round(Math.min(100, Math.max(0, n)))),
  // No max here: a weak match can list many gaps. Lists are trimmed after parsing.
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  bullets: z.array(groundedLine),
  coldEmail: z.object({ subject: z.string().min(1), body: z.string().min(1) }),
  linkedinNote: z.string().min(1),
  // Added later: kits saved before these existed parse with an empty string.
  referralNote: z.string().default(""),
  whyCompany: z.string().default(""),
  // At least two (day 3 and day 7). The model sometimes adds a third; rules keep the first two.
  followUps: z.array(z.object({ day: z.number().int(), subject: z.string(), body: z.string() })).min(2),
  coverLetter: z.string().min(1),
});
export type Kit = z.infer<typeof kitSchema>;

export const LINKEDIN_NOTE_LIMIT = 300;
