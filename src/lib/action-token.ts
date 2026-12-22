import { createHmac, timingSafeEqual } from "node:crypto";

// Signed one-click links for reminder emails: "I sent the follow-up",
// "They replied", "Rejected". The link carries the kit, the action and an
// expiry, signed with a server secret, so it can't be forged or reused later.

export const ACTIONS = ["followed_up", "replied", "rejected"] as const;
export type KitAction = (typeof ACTIONS)[number];

type Payload = { k: string; a: KitAction; e: number };

const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url");

function secret(): string {
  const s = process.env.ACTION_LINK_SECRET;
  if (!s || s.length < 32) throw new Error("ACTION_LINK_SECRET must be set (32+ characters)");
  return s;
}

const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

export function createActionToken(kitId: string, action: KitAction, ttlDays = 14, now = Date.now()): string {
  const body = b64(JSON.stringify({ k: kitId, a: action, e: now + ttlDays * 86_400_000 } satisfies Payload));
  return `${body}.${sign(body)}`;
}

export function verifyActionToken(token: string, now = Date.now()): { kitId: string; action: KitAction } | null {
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    if (typeof p.k !== "string" || !ACTIONS.includes(p.a) || typeof p.e !== "number" || p.e < now) return null;
    return { kitId: p.k, action: p.a };
  } catch {
    return null;
  }
}
