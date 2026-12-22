import "server-only";
import { kitSchema, LINKEDIN_NOTE_LIMIT, type Kit, type KitInput } from "./kit";
import { isGrounded, numbersAreBacked } from "./grounding";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const TIMEOUT_MS = 45_000;

const SYSTEM_PROMPT = `You help a job seeker apply to one specific job.
You get their resume and a job description. Write outreach that gets a reply from a real person.

Hard rules:
- Use ONLY facts that are in the resume. Never invent skills, tools, numbers, companies, titles or dates.
- For every bullet, "source" must be copied word for word from the resume line it is based on.
- If the job wants something the resume lacks, put it in missingSkills. Never claim it.
- Be specific to this company and role. No generic filler ("I am passionate about...", "dynamic team").
- coldEmail: under 120 words, addressed to the hiring manager or founder, with a clear ask for a short call.
- linkedinNote: under ${LINKEDIN_NOTE_LIMIT} characters, friendly, no links.
- followUps: exactly two short polite follow-up emails, for day 3 and day 7, each under 60 words.
- coverLetter: under 250 words, 3 short paragraphs.
- matchScore: an honest 0-100 fit based on how many of the job's must-haves the resume covers.
- company and role: taken from the job description ("Unknown company" if it is not named).`;

// The JSON shape Gemini must return (Gemini's OpenAPI-subset schema).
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
    "company", "role", "matchScore", "matchedSkills", "missingSkills",
    "bullets", "coldEmail", "linkedinNote", "followUps", "coverLetter",
  ],
};

export class KitGenerationError extends Error {}
/** The model service was busy or down. Not the user's input, so worth retrying later. */
export class ModelUnavailableError extends KitGenerationError {}

const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [1500, 3500];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generateKit(input: KitInput): Promise<Kit> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new KitGenerationError("GEMINI_API_KEY is not set");

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{
      role: "user",
      parts: [{ text: `RESUME:\n${input.resume}\n\nJOB DESCRIPTION:\n${input.jobDescription}` }],
    }],
    generationConfig: {
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  // Gemini returns 503 when it is overloaded. Retry a couple of times with a
  // short backoff before telling the user.
  let res: Response | null = null;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body,
    });
    if (res.ok || !RETRY_STATUSES.has(res.status) || attempt === RETRY_DELAYS_MS.length) break;
    console.warn(`Gemini ${res.status}, retrying (attempt ${attempt + 1})`);
    await sleep(RETRY_DELAYS_MS[attempt]);
  }

  if (!res || !res.ok) {
    const status = res?.status ?? 0;
    const detail = res ? (await res.text()).slice(0, 300) : "no response";
    const ErrorType = RETRY_STATUSES.has(status) ? ModelUnavailableError : KitGenerationError;
    throw new ErrorType(`Gemini returned ${status}: ${detail}`);
  }

  const data = await res.json();
  // Thinking models can return several parts. Keep only the answer text, not the thoughts.
  const parts: Array<{ text?: unknown; thought?: boolean }> = data?.candidates?.[0]?.content?.parts ?? [];
  const raw = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text as string)
    .join("");
  if (!raw) throw new KitGenerationError("Gemini returned no content");

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new KitGenerationError("Gemini returned invalid JSON");
  }

  const result = kitSchema.safeParse(parsed);
  if (!result.success) throw new KitGenerationError(`Unexpected kit shape: ${result.error.message}`);
  return enforceRules(result.data, input.resume);
}

/** Drop invented claims and enforce limits the model may have ignored. */
function enforceRules(kit: Kit, resume: string): Kit {
  // A resume with nothing relevant can end with zero bullets. That's an honest
  // answer, so we return it instead of failing; the UI explains it.
  const bullets = kit.bullets
    .filter((b) => isGrounded(b.source, resume) && numbersAreBacked(b.text, b.source))
    .slice(0, 6);

  let linkedinNote = kit.linkedinNote.trim();
  if (linkedinNote.length > LINKEDIN_NOTE_LIMIT) {
    const cut = linkedinNote.slice(0, LINKEDIN_NOTE_LIMIT);
    linkedinNote = cut.slice(0, Math.max(cut.lastIndexOf("."), cut.lastIndexOf(" "))).trim();
  }

  return {
    ...kit,
    matchScore: Math.min(100, Math.max(0, kit.matchScore)),
    matchedSkills: kit.matchedSkills.slice(0, 15),
    missingSkills: kit.missingSkills.slice(0, 10),
    bullets,
    linkedinNote,
    followUps: kit.followUps.map((f, i) => ({ ...f, day: i === 0 ? 3 : 7 })),
  };
}
