import { SAMPLE_JD, SAMPLE_KIT, SAMPLE_RESUME } from "./sample";

// The model is mocked: these tests cover generateKit's own checks and retry.
const call = vi.hoisted(() => vi.fn());
vi.mock("./ai", async () => {
  const actual = await vi.importActual<typeof import("./ai")>("./ai");
  return { ...actual, callGemini: call };
});

const { generateKit } = await import("./gemini");
const { KitGenerationError } = await import("./ai");
const input = { resume: SAMPLE_RESUME, jobDescription: SAMPLE_JD };

beforeEach(() => {
  call.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("generateKit", () => {
  test("returns a clean kit after one model call", async () => {
    call.mockResolvedValue(SAMPLE_KIT);
    const kit = await generateKit(input);
    expect(kit.company).toBe("Coinbook");
    expect(call).toHaveBeenCalledTimes(1);
  });

  test("retries once when the prose invents a number, and names it in the feedback", async () => {
    call
      .mockResolvedValueOnce({ ...SAMPLE_KIT, coverLetter: SAMPLE_KIT.coverLetter + "\n\nI cut latency by 82%." })
      .mockResolvedValueOnce(SAMPLE_KIT);
    await generateKit(input);
    expect(call).toHaveBeenCalledTimes(2);
    expect(call.mock.calls[1][0].user).toContain("82");
  });

  test("fails when the second attempt still invents numbers", async () => {
    call.mockResolvedValue({ ...SAMPLE_KIT, coldEmail: { subject: "Hi", body: "I served 3 million users." } });
    await expect(generateKit(input)).rejects.toBeInstanceOf(KitGenerationError);
    expect(call).toHaveBeenCalledTimes(2);
  });

  test("asks again for paragraphs when the cover letter comes back as one block", async () => {
    call
      .mockResolvedValueOnce({ ...SAMPLE_KIT, coverLetter: SAMPLE_KIT.coverLetter.replace(/\n\s*\n/g, " ") })
      .mockResolvedValueOnce(SAMPLE_KIT);
    const kit = await generateKit(input);
    expect(call.mock.calls[1][0].user).toContain("4 paragraphs");
    expect(kit.coverLetter.split(/\n\s*\n/).length).toBeGreaterThanOrEqual(3);
  });

  test("accepts a flat cover letter on the second try rather than failing the user", async () => {
    const flat = { ...SAMPLE_KIT, coverLetter: SAMPLE_KIT.coverLetter.replace(/\n\s*\n/g, " ") };
    call.mockResolvedValue(flat);
    await expect(generateKit(input)).resolves.toBeTruthy();
  });

  test("asks for a fuller cover letter when it is too short", async () => {
    call
      .mockResolvedValueOnce({ ...SAMPLE_KIT, coverLetter: "Para one.\n\nPara two.\n\nPara three.\n\nThanks." })
      .mockResolvedValueOnce(SAMPLE_KIT);
    await generateKit(input);
    expect(call.mock.calls[1][0].user).toContain("too short");
  });

  test("rejects a response that doesn't match the kit shape", async () => {
    call.mockResolvedValue({ company: "X" });
    await expect(generateKit(input)).rejects.toThrow("Unexpected kit shape");
  });
});
