import { DAY, nextStep } from "./tracker";

const NOW = new Date("2026-12-23T12:00:00Z");
const ago = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();

describe("nextStep", () => {
  test("a draft asks the user to send it", () => {
    expect(nextStep("draft", null, NOW)).toEqual({ label: "Send the email", tone: "todo" });
  });

  test("a fresh send waits, showing the follow-up date", () => {
    const s = nextStep("sent", ago(1), NOW);
    expect(s.tone).toBe("wait");
    expect(s.label).toMatch(/^Follow up on /);
  });

  test("the day-3 follow-up is due after 3 days", () => {
    expect(nextStep("sent", ago(3), NOW)).toEqual({ label: "Send day 3 follow-up", tone: "due" });
  });

  test("the day-7 follow-up is due after 7 days", () => {
    expect(nextStep("followed_up", ago(5), NOW).tone).toBe("wait");
    expect(nextStep("followed_up", ago(7), NOW)).toEqual({ label: "Send day 7 follow-up", tone: "due" });
  });

  test("replied and rejected", () => {
    expect(nextStep("replied", ago(2), NOW).tone).toBe("todo");
    expect(nextStep("rejected", ago(2), NOW)).toEqual({ label: "Closed", tone: "done" });
  });
});
