import "server-only";
import { callGemini, KitGenerationError } from "./ai";
import { inventedNumbers } from "./rules";
import { groundResume, RESUME_RESPONSE_SCHEMA, RESUME_SYSTEM_PROMPT, tailoredResumeSchema, type TailoredResume } from "./resume";

export async function generateTailoredResume(resume: string, jobDescription: string): Promise<TailoredResume> {
  const raw = await callGemini({
    system: RESUME_SYSTEM_PROMPT,
    user: `RESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jobDescription}`,
    schema: RESUME_RESPONSE_SCHEMA,
    temperature: 0.3,
  });
  const parsed = tailoredResumeSchema.safeParse(raw);
  if (!parsed.success) throw new KitGenerationError(`Unexpected resume shape: ${parsed.error.message}`);

  const grounded = groundResume(parsed.data, resume);
  // The summary is free text: drop it rather than ship a number the candidate never wrote.
  if (inventedNumbers(grounded.summary, `${resume}\n${jobDescription}`).length > 0) grounded.summary = "";
  if (grounded.experience.length === 0 && grounded.projects.length === 0) {
    throw new KitGenerationError("Nothing in the resume could be matched to this job");
  }
  return grounded;
}
