import { LINKEDIN_NOTE_LIMIT, type Kit } from "./kit";
import { isGrounded, numbersAreBacked } from "./grounding";

/**
 * Numbers in generated prose that appear in neither the resume nor the job post.
 * "15-minute call" style durations are allowed: they're an ask, not a claim.
 */
export function inventedNumbers(text: string, sources: string): string[] {
  const allowed = new Set(sources.match(/\d+(?:\.\d+)?/g) ?? []);
  const claims = text.replace(/\b\d+\s*-?\s*(?:minutes?|mins?)\b/gi, "");
  const found = claims.match(/\d+(?:\.\d+)?/g) ?? [];
  return [...new Set(found.filter((n) => !allowed.has(n)))];
}

/** Every piece of prose in a kit, for the invented-number check. */
export function kitProse(kit: Kit): string {
  return [
    kit.coldEmail.subject,
    kit.coldEmail.body,
    kit.linkedinNote,
    kit.referralNote,
    kit.whyCompany,
    kit.coverLetter,
    ...kit.followUps.flatMap((f) => [f.subject, f.body]),
  ].join("\n");
}

/** Drop invented claims and enforce limits the model may have ignored. */
export function enforceRules(kit: Kit, resume: string): Kit {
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
    followUps: kit.followUps.slice(0, 2).map((f, i) => ({ ...f, day: i === 0 ? 3 : 7 })),
  };
}
