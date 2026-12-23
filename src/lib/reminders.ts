import type { Kit } from "./kit";
import { createActionToken, type KitAction } from "./action-token";

export type ReminderDay = 3 | 7;

export type ReminderEmail = { subject: string; html: string; text: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * The reminder sent when a follow-up is due. It carries the ready follow-up
 * message and three links that open a confirm page (never a one-click change,
 * because mail scanners open links on their own).
 */
export function buildReminderEmail({ appUrl, kitId, kit, day }: { appUrl: string; kitId: string; kit: Kit; day: ReminderDay }): ReminderEmail {
  const followUp = kit.followUps.find((f) => f.day === day) ?? kit.followUps[day === 3 ? 0 : 1];
  const link = (action: KitAction) => `${appUrl}/r/${createActionToken(kitId, action)}`;
  const actions: { label: string; action: KitAction }[] = [
    { label: day === 3 ? "I sent the follow-up" : "I sent the final follow-up", action: "followed_up" },
    { label: "They replied", action: "replied" },
    { label: "I was rejected", action: "rejected" },
  ];

  const subject = `Time to follow up with ${kit.company} (day ${day})`;
  const intro = `It's been ${day} days since you applied to ${kit.role} at ${kit.company}. A short, polite follow-up often gets the reply.`;

  const text = [
    intro,
    "",
    `Subject: ${followUp.subject}`,
    followUp.body,
    "",
    "Update your tracker:",
    ...actions.map((a) => `- ${a.label}: ${link(a.action)}`),
    "",
    `Open the full kit: ${appUrl}/kit/${kitId}`,
  ].join("\n");

  const button = (label: string, href: string, primary: boolean) =>
    `<a href="${esc(href)}" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 14px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;${
      primary ? "background:#dc8a52;color:#1b0e05" : "background:#f1efec;color:#16181d"
    }">${esc(label)}</a>`;

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f7f7f5;font-family:Inter,Segoe UI,Arial,sans-serif;color:#16181d">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #e4e4e0">
<p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:.08em;color:#3b5bdb">JOBKIT · FOLLOW-UP DUE</p>
<h1 style="margin:0 0 12px;font-size:20px">${esc(kit.role)} at ${esc(kit.company)}</h1>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5f6470">${esc(intro)}</p>
<div style="background:#f7f7f5;border-radius:8px;padding:14px;margin-bottom:18px">
<p style="margin:0 0 8px;font-size:13px;font-weight:600">Subject: ${esc(followUp.subject)}</p>
<p style="margin:0;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(followUp.body)}</p>
</div>
<p style="margin:0 0 6px;font-size:13px;font-weight:600">Update your tracker</p>
${actions.map((a, i) => button(a.label, link(a.action), i === 0)).join("")}
<p style="margin:18px 0 0;font-size:12px;color:#8a8a92"><a href="${esc(`${appUrl}/kit/${kitId}`)}" style="color:#3b5bdb">Open the full kit</a> · You get this because you marked this application as sent in JobKit.</p>
</div></body></html>`;

  return { subject, html, text };
}

/** Send one email through Resend. Returns false (and logs) instead of throwing, so one failure can't stop the batch. */
export async function sendEmail({ to, email }: { to: string; email: ReminderEmail }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.REMINDER_FROM_EMAIL;
  if (!key || !from) {
    console.warn("reminders: RESEND_API_KEY / REMINDER_FROM_EMAIL not set, not sending");
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: email.subject, html: email.html, text: email.text }),
    signal: AbortSignal.timeout(15_000),
  }).catch((e) => {
    console.error("reminders: send failed", e);
    return null;
  });
  if (!res?.ok) {
    console.error("reminders: Resend answered", res?.status, res ? (await res.text()).slice(0, 200) : "");
    return false;
  }
  return true;
}
