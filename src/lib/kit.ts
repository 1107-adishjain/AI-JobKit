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
  matchScore: z.number().int().min(0).max(100),
  matchedSkills: z.array(z.string()).max(15),
  missingSkills: z.array(z.string()).max(10),
  bullets: z.array(groundedLine).min(1).max(6),
  coldEmail: z.object({ subject: z.string().min(1), body: z.string().min(1) }),
  linkedinNote: z.string().min(1),
  followUps: z.array(z.object({ day: z.number().int(), subject: z.string(), body: z.string() })).length(2),
  coverLetter: z.string().min(1),
});
export type Kit = z.infer<typeof kitSchema>;

export const LINKEDIN_NOTE_LIMIT = 300;
