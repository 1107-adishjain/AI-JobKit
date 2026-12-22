import { verifyActionToken } from "./action-token";
import { buildReminderEmail, sendEmail } from "./reminders";
import { SAMPLE_KIT } from "./sample";

beforeEach(() => vi.stubEnv("ACTION_LINK_SECRET", "x".repeat(40)));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const build = (day: 3 | 7) => buildReminderEmail({ appUrl: "https://jobkit.test", kitId: "kit-1", kit: SAMPLE_KIT, day });

describe("buildReminderEmail", () => {
  test("names the company and carries the right follow-up message", () => {
    const day3 = build(3);
    expect(day3.subject).toBe("Time to follow up with Coinbook (day 3)");
    expect(day3.text).toContain(SAMPLE_KIT.followUps[0].body);
    expect(build(7).text).toContain(SAMPLE_KIT.followUps[1].body);
  });

  test("its links open the confirm page with valid signed tokens", () => {
    const links = build(3).text.match(/https:\/\/jobkit\.test\/r\/[^\s]+/g) ?? [];
    expect(links).toHaveLength(3);
    const actions = links.map((l) => verifyActionToken(l.split("/r/")[1])?.action);
    expect(actions).toEqual(["followed_up", "replied", "rejected"]);
  });

  test("escapes HTML from the kit", () => {
    const html = buildReminderEmail({ appUrl: "https://jobkit.test", kitId: "k", kit: { ...SAMPLE_KIT, company: "<script>x</script>" }, day: 3 }).html;
    expect(html).not.toContain("<script>x</script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("sendEmail", () => {
  const email = { subject: "s", html: "<p>h</p>", text: "t" };

  test("does nothing and returns false without Resend settings", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendEmail({ to: "a@b.c", email })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("posts to Resend and reports success", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("REMINDER_FROM_EMAIL", "JobKit <hi@jobkit.test>");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendEmail({ to: "a@b.c", email })).toBe(true);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.resend.com/emails");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ to: ["a@b.c"], subject: "s" });
  });

  test("returns false instead of throwing when Resend fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("REMINDER_FROM_EMAIL", "JobKit <hi@jobkit.test>");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("bad", { status: 422 })));
    expect(await sendEmail({ to: "a@b.c", email })).toBe(false);
  });
});
