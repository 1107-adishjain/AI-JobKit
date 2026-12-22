// The "no invented claims" check. The model must quote the resume line behind
// every tailored bullet. Here we confirm that quote really is in the resume, and
// drop any bullet whose source we can't find. That is our defence against the
// model making up skills, numbers or jobs.

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9%+.#\s]/g, " ").replace(/\s+/g, " ").trim();

const words = (s: string) => normalize(s).split(" ").filter((w) => w.length > 2);

/** True when the quoted source is in the resume, allowing small wording changes. */
export function isGrounded(source: string, resume: string): boolean {
  const src = normalize(source);
  if (!src) return false;
  const res = normalize(resume);
  if (res.includes(src)) return true;

  // Fallback: at least 80% of the quote's meaningful words appear in the resume.
  const srcWords = words(source);
  if (srcWords.length < 3) return false;
  const resumeWords = new Set(words(resume));
  const hits = srcWords.filter((w) => resumeWords.has(w)).length;
  return hits / srcWords.length >= 0.8;
}

/** Every number in the bullet (7 months, 46 tests, 82%) must also be in its source. */
export function numbersAreBacked(text: string, source: string): boolean {
  const nums = (s: string) => s.match(/\d+(?:\.\d+)?/g) ?? [];
  const backed = new Set(nums(source));
  return nums(text).every((n) => backed.has(n));
}
