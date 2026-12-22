// What the user should do next for an application. Shared by the tracker page,
// the kit page and the follow-up reminder emails.

export const DAY = 24 * 60 * 60 * 1000;

export type Status = "draft" | "sent" | "followed_up" | "replied" | "rejected";
export type NextStep = { label: string; tone: "due" | "todo" | "wait" | "done" };

const fmt = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export function nextStep(status: string, sentAt: string | null, now: Date = new Date()): NextStep {
  const sent = sentAt ? new Date(sentAt) : null;
  const daysSince = sent ? (now.getTime() - sent.getTime()) / DAY : 0;
  switch (status) {
    case "draft":
      return { label: "Send the email", tone: "todo" };
    case "sent":
      if (!sent) return { label: "Follow up in 3 days", tone: "wait" };
      return daysSince >= 3
        ? { label: "Send day 3 follow-up", tone: "due" }
        : { label: `Follow up on ${fmt(new Date(sent.getTime() + 3 * DAY))}`, tone: "wait" };
    case "followed_up":
      if (!sent) return { label: "Final follow-up in 7 days", tone: "wait" };
      return daysSince >= 7
        ? { label: "Send day 7 follow-up", tone: "due" }
        : { label: `Final follow-up on ${fmt(new Date(sent.getTime() + 7 * DAY))}`, tone: "wait" };
    case "replied":
      return { label: "Reply and prepare", tone: "todo" };
    default:
      return { label: "Closed", tone: "done" };
  }
}

export const TONE_CLASS: Record<NextStep["tone"], string> = {
  due: "bg-warn-soft text-warn",
  todo: "bg-accent-soft text-accent",
  wait: "bg-surface-2 text-muted",
  done: "text-muted",
};
