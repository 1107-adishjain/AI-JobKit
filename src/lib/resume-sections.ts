// Reads sections straight out of the resume text, word for word. Used for
// parts the model kept shortening or dropping (achievements, leadership):
// copying them deterministically is both more faithful and fully grounded.

export type SectionEntry = { heading: string; dates: string; bullets: string[] };

const HEADING =
  /^(education|(work |professional )?experience|technical skills|skills|projects|leadership|positions? of responsibility|extra[- ]?curricular( activities)?|volunteering|achievements|awards( (and|&) honou?rs)?|honou?rs|certifications?|publications|interests|summary|profile|objective)\s*:?$/i;

const BULLET = /^[•\-–*▪●◦]\s*/;
const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const DATE = `(?:${MONTH}\\s+\\d{4}|\\d{4})`;
const DATE_RANGE = new RegExp(`\\s*(${DATE}\\s*[–—-]\\s*(?:${DATE}|present|current|now))\\s*$`, "i");

/** Splits resume text into { heading -> lines } using common section titles. */
export function splitSections(text: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.length <= 40 && HEADING.test(line)) {
      current = [];
      out.set(line.replace(/:$/, "").toLowerCase(), current);
    } else if (current) {
      current.push(line);
    }
  }
  return out;
}

/** Bullet lines, with wrapped continuation lines joined back on. */
export function bulletsOf(lines: string[]): string[] {
  const out: string[] = [];
  for (const line of lines) {
    if (BULLET.test(line) || out.length === 0) out.push(line.replace(BULLET, ""));
    else out[out.length - 1] += ` ${line}`;
  }
  return out.map((b) => b.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/**
 * Entries such as "E-Cell — Tech Lead, IIIT Bhopal  Dec 2025 – Present" followed
 * by bullets. A non-bullet line starts a new entry when it ends in a date range,
 * or when it starts with a capital and the previous bullet ended a sentence;
 * otherwise it is a wrapped continuation of the previous bullet.
 */
export function entriesOf(lines: string[]): SectionEntry[] {
  const out: SectionEntry[] = [];
  for (const line of lines) {
    const cur = out[out.length - 1];
    if (BULLET.test(line)) {
      if (!cur) out.push({ heading: "", dates: "", bullets: [line.replace(BULLET, "")] });
      else cur.bullets.push(line.replace(BULLET, ""));
      continue;
    }
    const last = cur?.bullets[cur.bullets.length - 1];
    const dated = DATE_RANGE.test(line);
    const startsEntry = dated || !cur || (cur.bullets.length > 0 && /[.!?)]$/.test(last ?? "") && /^[A-Z0-9]/.test(line));
    if (startsEntry) {
      const m = line.match(DATE_RANGE);
      out.push({ heading: m ? line.slice(0, m.index).trim() : line, dates: m ? m[1] : "", bullets: [] });
    } else if (cur && cur.bullets.length > 0) {
      cur.bullets[cur.bullets.length - 1] += ` ${line}`;
    } else if (cur) {
      cur.heading += ` ${line}`;
    }
  }
  return out
    .map((e) => ({ ...e, heading: e.heading.replace(/\s+/g, " ").trim(), bullets: e.bullets.map((b) => b.replace(/\s+/g, " ").trim()) }))
    .filter((e) => e.heading || e.bullets.length);
}

const ACHIEVEMENT_KEYS = /^(achievements|awards|honou?rs|certifications?)/;
const LEADERSHIP_KEYS = /^(leadership|positions? of responsibility|extra[- ]?curricular|volunteering)/;

/** Achievements and leadership exactly as the candidate wrote them. */
export function extractExtras(resume: string): { achievements: string[]; leadership: SectionEntry[] } {
  const sections = splitSections(resume);
  const achievements: string[] = [];
  const leadership: SectionEntry[] = [];
  for (const [key, lines] of sections) {
    if (ACHIEVEMENT_KEYS.test(key)) achievements.push(...bulletsOf(lines));
    else if (LEADERSHIP_KEYS.test(key)) leadership.push(...entriesOf(lines));
  }
  return { achievements: achievements.slice(0, 6), leadership: leadership.slice(0, 4) };
}
