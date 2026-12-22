import { callGemini, KitGenerationError, ModelUnavailableError } from "./ai";

const ok = (text: string, extraParts: object[] = []) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [...extraParts, { text }] } }] }), { status: 200 });
const status = (code: number) => new Response("busy", { status: code });

const args = { system: "s", user: "u", schema: {} };

describe("callGemini", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  test("returns the parsed JSON answer and ignores thought parts", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok('{"a":1}', [{ text: "thinking...", thought: true }]));
    vi.stubGlobal("fetch", fetchMock);
    await expect(callGemini(args)).resolves.toEqual({ a: 1 });
  });

  test("retries a 503 and succeeds", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(status(503)).mockResolvedValueOnce(ok('{"a":2}'));
    vi.stubGlobal("fetch", fetchMock);
    const p = callGemini(args);
    await vi.runAllTimersAsync();
    await expect(p).resolves.toEqual({ a: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("falls back to the second model when the first stays overloaded", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) =>
      url.includes("gemini-3.1-flash-lite") ? ok('{"from":"fallback"}') : status(503),
    );
    vi.stubGlobal("fetch", fetchMock);
    const p = callGemini(args);
    await vi.runAllTimersAsync();
    await expect(p).resolves.toEqual({ from: "fallback" });
    expect(fetchMock).toHaveBeenCalledTimes(4); // 3 tries on the main model, then the fallback
  });

  test("gives up with ModelUnavailableError when both models stay overloaded", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => status(503));
    vi.stubGlobal("fetch", fetchMock);
    const p = callGemini(args);
    const assertion = expect(p).rejects.toBeInstanceOf(ModelUnavailableError);
    await vi.runAllTimersAsync();
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  test("does not retry a 400 and throws KitGenerationError", async () => {
    const fetchMock = vi.fn().mockResolvedValue(status(400));
    vi.stubGlobal("fetch", fetchMock);
    const err = await callGemini(args).catch((e) => e);
    expect(err).toBeInstanceOf(KitGenerationError);
    expect(err).not.toBeInstanceOf(ModelUnavailableError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("rejects a non-JSON answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ok("not json")));
    await expect(callGemini(args)).rejects.toThrow("invalid JSON");
  });

  test("fails fast without an API key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(callGemini(args)).rejects.toThrow("GEMINI_API_KEY");
  });
});
