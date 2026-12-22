import "server-only";

// Thin Gemini client shared by every generator: JSON-schema output, retries on
// overload, and only the answer text (never the model's "thought" parts).

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
// Used only when the main model is overloaded, so a busy model doesn't fail the user.
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.1-flash-lite";
const TIMEOUT_MS = 45_000;
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [1500, 3500];

export class KitGenerationError extends Error {}
/** The model service was busy or down. Not the user's input, so worth retrying later. */
export class ModelUnavailableError extends KitGenerationError {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function callGemini({
  system,
  user,
  schema,
  temperature = 0.4,
}: {
  system: string;
  user: string;
  schema: object;
  temperature?: number;
}): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new KitGenerationError("GEMINI_API_KEY is not set");

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: { temperature, responseMimeType: "application/json", responseSchema: schema },
  });

  let res: Response | null = null;
  const models = FALLBACK_MODEL && FALLBACK_MODEL !== MODEL ? [MODEL, FALLBACK_MODEL] : [MODEL];
  for (const model of models) {
    res = await requestWithRetry(model, apiKey, body);
    if (res.ok || !RETRY_STATUSES.has(res.status)) break;
    if (model !== models[models.length - 1]) console.warn(`Gemini ${model} overloaded, falling back to ${FALLBACK_MODEL}`);
  }

  if (!res || !res.ok) {
    const status = res?.status ?? 0;
    const detail = res ? (await res.text()).slice(0, 300) : "no response";
    const ErrorType = RETRY_STATUSES.has(status) ? ModelUnavailableError : KitGenerationError;
    throw new ErrorType(`Gemini returned ${status}: ${detail}`);
  }

  const data = await res.json();
  const parts: Array<{ text?: unknown; thought?: boolean }> = data?.candidates?.[0]?.content?.parts ?? [];
  const raw = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text as string)
    .join("");
  if (!raw) throw new KitGenerationError("Gemini returned no content");

  try {
    return JSON.parse(raw);
  } catch {
    throw new KitGenerationError("Gemini returned invalid JSON");
  }
}

async function requestWithRetry(model: string, apiKey: string, body: string): Promise<Response> {
  let res!: Response;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body,
    });
    if (res.ok || !RETRY_STATUSES.has(res.status) || attempt === RETRY_DELAYS_MS.length) return res;
    console.warn(`Gemini ${model} ${res.status}, retrying (attempt ${attempt + 1})`);
    await sleep(RETRY_DELAYS_MS[attempt]);
  }
  return res;
}
