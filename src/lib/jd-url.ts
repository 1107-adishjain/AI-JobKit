import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// Turn a job link into job-description text. Greenhouse, Lever and Ashby have
// public JSON APIs, so we use those. Other career pages are fetched and read.
// LinkedIn blocks automated reading, so we ask for the text instead.

export type JobSource =
  | { kind: "greenhouse"; board: string; id: string }
  | { kind: "lever"; company: string; id: string }
  | { kind: "ashby"; org: string; id: string }
  | { kind: "linkedin" }
  | { kind: "page"; url: URL };

export class JobLinkError extends Error {}

export const LINKEDIN_MESSAGE =
  "LinkedIn links can't be read automatically. Open the job on LinkedIn, copy the description, and paste it instead.";

export const GREENHOUSE_PRIVATE_MESSAGE =
  "That's your own application page on Greenhouse, which needs your login. Paste the public job link instead (job-boards.greenhouse.io/...), or copy the description.";

export function parseJobUrl(input: string): JobSource {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new JobLinkError("That doesn't look like a link. Paste the full URL, starting with https://");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new JobLinkError("Only web links (https://) are supported.");

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "linkedin.com" || host.endsWith(".linkedin.com") || host === "lnkd.in") return { kind: "linkedin" };
  if (host === "my.greenhouse.io") throw new JobLinkError(GREENHOUSE_PRIVATE_MESSAGE);

  if ((host === "boards.greenhouse.io" || host === "job-boards.greenhouse.io") && parts[1] === "jobs" && parts[2]) {
    return { kind: "greenhouse", board: parts[0], id: parts[2] };
  }
  if (host === "jobs.lever.co" && parts.length >= 2) return { kind: "lever", company: parts[0], id: parts[1] };
  if (host === "jobs.ashbyhq.com" && parts.length >= 2) return { kind: "ashby", org: parts[0], id: parts[1] };

  return { kind: "page", url };
}

/** HTML (possibly entity-escaped, as Greenhouse returns it) to readable plain text. */
export function htmlToText(html: string): string {
  const decoded = html.includes("&lt;") ? decodeEntities(html) : html;
  return decodeEntities(
    decoded
      .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|ul|ol|tr|section)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "- ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\u00A0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decodeEntities(s: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', mdash: "-", ndash: "-", hellip: "..." };
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => named[n.toLowerCase()] ?? m);
}

/** True for loopback, private, link-local and other addresses a public fetch must never reach. */
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateAddress(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe80");
}

async function assertPublicHost(hostname: string) {
  const addresses = isIP(hostname) ? [{ address: hostname }] : await lookup(hostname, { all: true }).catch(() => []);
  if (addresses.length === 0) throw new JobLinkError("We couldn't reach that website.");
  if (addresses.some((a) => isPrivateAddress(a.address))) throw new JobLinkError("That link isn't a public web page.");
}

const MAX_BYTES = 2 * 1024 * 1024;

/** Fetch a public page safely: public hosts only, every redirect re-checked, size and time capped. */
async function safeFetch(start: URL, accept: string, maxBytes = MAX_BYTES, init: { method?: string; body?: string; contentType?: string } = {}): Promise<string> {
  let url = start;
  for (let hop = 0; hop < 4; hop++) {
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new JobLinkError("Only web links are supported.");
    await assertPublicHost(url.hostname);
    const res = await fetch(url, {
      method: init.method ?? "GET",
      body: init.body,
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
      headers: {
        Accept: accept,
        "User-Agent": "Mozilla/5.0 (compatible; JobKit/1.0; +job-description-reader)",
        ...(init.contentType ? { "Content-Type": init.contentType } : {}),
      },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      continue;
    }
    if (!res.ok) throw new JobLinkError(`That page answered with an error (${res.status}). Is the job still open?`);
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > maxBytes) throw new JobLinkError("That page is too large to read.");
    const text = await res.text();
    if (text.length > maxBytes) throw new JobLinkError("That page is too large to read.");
    return text;
  }
  throw new JobLinkError("That link redirects too many times.");
}

export type JobPosting = { text: string; title: string; company: string; source: JobSource["kind"]; minLength?: number };

async function fromGreenhouse(board: string, id: string): Promise<JobPosting> {
  const raw = await safeFetch(new URL(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs/${encodeURIComponent(id)}`), "application/json");
  const job = JSON.parse(raw);
  const company = job.company_name || board;
  const location = job.location?.name ? `Location: ${job.location.name}\n\n` : "";
  return { title: job.title, company, source: "greenhouse", text: `${job.title} at ${company}\n${location}${htmlToText(job.content ?? "")}`, minLength: 100 };
}

async function fromLever(company: string, id: string): Promise<JobPosting> {
  const raw = await safeFetch(new URL(`https://api.lever.co/v0/postings/${encodeURIComponent(company)}/${encodeURIComponent(id)}`), "application/json");
  const job = JSON.parse(raw);
  const lists = (job.lists ?? []).map((l: { text: string; content: string }) => `${l.text}\n${htmlToText(l.content)}`).join("\n\n");
  const location = job.categories?.location ? `Location: ${job.categories.location}\n\n` : "";
  const commitment = job.categories?.commitment ? `Type: ${job.categories.commitment}\n` : "";
  const team = job.categories?.team ? `Team: ${job.categories.team}\n` : "";
  const body = [job.openingPlain, job.descriptionPlain, lists, job.additionalPlain].filter(Boolean).join("\n\n");
  return { title: job.text, company, source: "lever", text: `${job.text} at ${company}\n${location}${team}${commitment}\n${body}`, minLength: 100 };
}

const ASHBY_QUERY = `query ApiJobPosting($organizationHostedJobsPageName: String!, $jobPostingId: String!) {
  jobPosting(organizationHostedJobsPageName: $organizationHostedJobsPageName, jobPostingId: $jobPostingId) {
    id title descriptionHtml locationName isRemote
  }
}`;

async function fromAshby(org: string, id: string): Promise<JobPosting> {
  // The hosted job page loads one posting through this endpoint. It's small and fast.
  try {
    const raw = await safeFetch(new URL("https://jobs.ashbyhq.com/api/non-user-graphql?op=ApiJobPosting"), "application/json", MAX_BYTES, {
      method: "POST",
      contentType: "application/json",
      body: JSON.stringify({ operationName: "ApiJobPosting", variables: { organizationHostedJobsPageName: org, jobPostingId: id }, query: ASHBY_QUERY }),
    });
    const job = JSON.parse(raw)?.data?.jobPosting;
    if (job?.descriptionHtml) {
      const location = job.locationName ? `Location: ${job.locationName}${job.isRemote ? " (remote)" : ""}\n\n` : "";
      return { title: job.title, company: org, source: "ashby", text: `${job.title} at ${org}\n${location}${htmlToText(job.descriptionHtml)}`, minLength: 100 };
    }
  } catch {
    // Fall back to the public board API below.
  }
  // Public board API: every open job of the company in one response, so allow a large body.
  const raw = await safeFetch(new URL(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(org)}?includeCompensation=true`), "application/json", 30 * 1024 * 1024);
  const job = (JSON.parse(raw).jobs ?? []).find((j: { id: string }) => j.id === id);
  if (!job) throw new JobLinkError("We couldn't find that job. It may have been closed.");
  const location = job.location ? `Location: ${job.location}${job.isRemote ? " (remote)" : ""}\n\n` : "";
  const pay = job.compensation?.compensationTierSummary ? `Compensation: ${job.compensation.compensationTierSummary}\n\n` : "";
  return { title: job.title, company: org, source: "ashby", text: `${job.title} at ${org}\n${location}${pay}${job.descriptionPlain ?? htmlToText(job.descriptionHtml ?? "")}`, minLength: 100 };
}

async function fromPage(url: URL): Promise<JobPosting> {
  const html = await safeFetch(url, "text/html,application/xhtml+xml");
  // Most career pages embed the posting as JSON-LD (it's what Google for Jobs reads).
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const items = Array.isArray(data) ? data : data["@graph"] ?? [data];
      const job = items.find((d: { "@type"?: string }) => d?.["@type"] === "JobPosting");
      if (job?.description) {
        const company = job.hiringOrganization?.name ?? url.hostname;
        return { title: job.title ?? "", company, source: "page", text: `${job.title ?? ""} at ${company}\n\n${htmlToText(job.description)}` };
      }
    } catch {
      // Malformed JSON-LD: fall through to reading the page text.
    }
  }
  const title = htmlToText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const body = htmlToText(html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html);
  return { title, company: url.hostname.replace(/^www\./, ""), source: "page", text: body };
}

export async function fetchJobPosting(input: string): Promise<JobPosting> {
  const source = parseJobUrl(input);
  let posting: JobPosting;
  try {
    if (source.kind === "linkedin") throw new JobLinkError(LINKEDIN_MESSAGE);
    posting =
      source.kind === "greenhouse" ? await fromGreenhouse(source.board, source.id)
      : source.kind === "lever" ? await fromLever(source.company, source.id)
      : source.kind === "ashby" ? await fromAshby(source.org, source.id)
      : await fromPage(source.url);
  } catch (e) {
    if (e instanceof JobLinkError) throw e;
    throw new JobLinkError("We couldn't read that link. Copy the job description and paste it instead.");
  }
  const text = posting.text.trim().slice(0, 15000);
  if (text.length < (posting.minLength ?? 300)) {
    throw new JobLinkError("We couldn't find a job description on that page. Copy the description and paste it instead.");
  }
  return { title: posting.title, company: posting.company, source: posting.source, text };
}
