import "server-only";
import { kitSchema, LINKEDIN_NOTE_LIMIT, type Kit, type KitInput } from "./kit";
import { callGemini, KitGenerationError } from "./ai";
import { enforceRules, inventedNumbers, kitProse } from "./rules";

export { KitGenerationError, ModelUnavailableError } from "./ai";

const SYSTEM_PROMPT = `You help a job seeker apply to one specific job.
You get their resume and a job description. Write material that gets a reply from a real person.

Hard rules:
- Use ONLY facts that are in the resume. Never invent skills, tools, numbers, companies, titles or dates.
- Never use a number that is not in the resume or the job description.
- For every bullet, "source" must be copied word for word from the resume line it is based on.
- If the job wants something the resume lacks, put it in missingSkills. Never claim it.
- Be specific to this company and role. No generic filler ("I am passionate about...", "dynamic team", "I am writing to express").

What to write:
- coldEmail: under 130 words, to the hiring manager or founder. Open with why this role, give the single strongest
  matching proof from the resume, end with a clear ask for a 15-minute call.
- linkedinNote: under ${LINKEDIN_NOTE_LIMIT} characters, friendly, no links.
- referralNote: a LinkedIn message (80-130 words) to an engineer who works at the company, asking if they would
  refer the candidate. Polite, specific about the role, mentions one strong proof, makes it easy to say yes.
- whyCompany: an answer (100-150 words) to the application-form question "Why do you want to work here?",
  tied to what the job description says the company does, plus how the candidate's real experience fits.
- followUps: exactly two short polite follow-up emails, for day 3 and day 7, each under 60 words.
- coverLetter: 260-340 words, exactly 4 paragraphs separated by a blank line ("\n\n"), then a sign-off line.
  Never open with "I am writing to apply" or "I am writing to express". Open with something specific to this company.
  1) A specific opening: the role, and what in the job description drew the candidate.
  2) and 3) Each takes one key requirement from the job description and proves it with concrete work from the resume
     (what was built, with which tools, and the result if the resume states one).
  4) A confident close with a clear next step.
- matchScore: an honest 0-100 fit based on how many of the job's must-haves the resume covers.
- company and role: taken from the job description ("Unknown company" if it is not named).`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    company: { type: "STRING" },
    role: { type: "STRING" },
    matchScore: { type: "INTEGER" },
    matchedSkills: { type: "ARRAY", items: { type: "STRING" } },
    missingSkills: { type: "ARRAY", items: { type: "STRING" } },
    bullets: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { text: { type: "STRING" }, source: { type: "STRING" } },
        required: ["text", "source"],
      },
    },
    coldEmail: {
      type: "OBJECT",
      properties: { subject: { type: "STRING" }, body: { type: "STRING" } },
      required: ["subject", "body"],
    },
    linkedinNote: { type: "STRING" },
    referralNote: { type: "STRING" },
    whyCompany: { type: "STRING" },
    followUps: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { day: { type: "INTEGER" }, subject: { type: "STRING" }, body: { type: "STRING" } },
        required: ["day", "subject", "body"],
      },
    },
    coverLetter: { type: "STRING" },
  },
  required: [
    "company", "role", "matchScore", "matchedSkills", "missingSkills", "bullets",
    "coldEmail", "linkedinNote", "referralNote", "whyCompany", "followUps", "coverLetter",
  ],
};

async function attempt(input: KitInput, feedback?: string): Promise<Kit> {
  const user = `RESUME:\n${input.resume}\n\nJOB DESCRIPTION:\n${input.jobDescription}` + (feedback ? `\n\n${feedback}` : "");
  const parsed = kitSchema.safeParse(await callGemini({ system: SYSTEM_PROMPT, user, schema: RESPONSE_SCHEMA }));
  if (!parsed.success) throw new KitGenerationError(`Unexpected kit shape: ${parsed.error.message}`);
  return enforceRules(parsed.data, input.resume);
}

const COVER_MIN_WORDS = 200;

/** Problems worth one more attempt: invented numbers (a must-fix), or a cover letter that is flat or thin. */
function problems(kit: Kit, sources: string) {
  const invented = inventedNumbers(kitProse(kit), sources);
  const paragraphs = kit.coverLetter.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const words = kit.coverLetter.trim().split(/\s+/).length;
  return { invented, flatCover: paragraphs < 3, shortCover: words < COVER_MIN_WORDS };
}

export async function generateKit(input: KitInput): Promise<Kit> {
  const sources = `${input.resume}\n${input.jobDescription}`;
  const kit = await attempt(input);
  const first = problems(kit, sources);
  if (first.invented.length === 0 && !first.flatCover && !first.shortCover) return kit;

  const notes: string[] = [];
  if (first.invented.length > 0) {
    notes.push(`Your previous answer used these numbers, which are not in the resume or job description: ${first.invented.join(", ")}. Do not use them.`);
  }
  if (first.flatCover) notes.push('The cover letter must be 4 paragraphs separated by blank lines ("\\n\\n").');
  if (first.shortCover) {
    notes.push("The cover letter was too short. Write 260-340 words: give each of the two middle paragraphs a concrete project or task from the resume, what was built and with which tools.");
  }
  console.warn("regenerating kit:", notes.join(" "));

  const retry = await attempt(input, `IMPORTANT: ${notes.join(" ")}`);
  const second = problems(retry, sources);
  // Invented numbers are a false claim, so they fail the request. Formatting alone does not.
  if (second.invented.length > 0) {
    throw new KitGenerationError(`Kit kept using invented numbers: ${second.invented.join(", ")}`);
  }
  return retry;
}
