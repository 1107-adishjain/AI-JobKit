export {};
// Network and DNS are mocked: these tests cover parsing, the API mappings and the SSRF guard.
const dns = vi.hoisted(() => ({ addresses: [{ address: "93.184.216.34" }] as { address: string }[] }));
vi.mock("node:dns/promises", () => ({ lookup: async () => dns.addresses }));

const { fetchJobPosting, GREENHOUSE_PRIVATE_MESSAGE, htmlToText, isPrivateAddress, JobLinkError, LINKEDIN_MESSAGE, parseJobUrl } = await import("./jd-url");

const LONG = "We are hiring a backend intern to build payment APIs in Node.js and Go. ".repeat(6);
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
const html = (body: string) => new Response(body, { status: 200, headers: { "Content-Type": "text/html" } });

beforeEach(() => {
  dns.addresses = [{ address: "93.184.216.34" }];
});
afterEach(() => vi.unstubAllGlobals());

describe("parseJobUrl", () => {
  test("recognises Greenhouse, Lever and Ashby links", () => {
    expect(parseJobUrl("https://boards.greenhouse.io/acme/jobs/123")).toEqual({ kind: "greenhouse", board: "acme", id: "123" });
    expect(parseJobUrl("https://job-boards.greenhouse.io/acme/jobs/456?gh_src=x")).toEqual({ kind: "greenhouse", board: "acme", id: "456" });
    expect(parseJobUrl("https://jobs.lever.co/acme/abc-123/apply")).toEqual({ kind: "lever", company: "acme", id: "abc-123" });
    expect(parseJobUrl("https://jobs.ashbyhq.com/acme/uuid-1")).toEqual({ kind: "ashby", org: "acme", id: "uuid-1" });
  });

  test("flags LinkedIn links", () => {
    expect(parseJobUrl("https://www.linkedin.com/jobs/view/123").kind).toBe("linkedin");
    expect(parseJobUrl("https://in.linkedin.com/jobs/view/123").kind).toBe("linkedin");
    expect(parseJobUrl("https://lnkd.in/abc").kind).toBe("linkedin");
  });

  test("explains that a my.greenhouse.io application page is private", () => {
    expect(() => parseJobUrl("https://my.greenhouse.io/applications/110773231")).toThrow(GREENHOUSE_PRIVATE_MESSAGE);
  });

  test("treats any other site as a page", () => {
    expect(parseJobUrl("https://careers.acme.com/jobs/1").kind).toBe("page");
  });

  test("rejects text that isn't a web link", () => {
    expect(() => parseJobUrl("not a url")).toThrow(JobLinkError);
    expect(() => parseJobUrl("file:///etc/passwd")).toThrow(JobLinkError);
  });
});

describe("isPrivateAddress", () => {
  test.each(["127.0.0.1", "10.0.0.5", "172.16.0.1", "192.168.1.1", "169.254.169.254", "0.0.0.0", "::1", "fd00::1", "::ffff:127.0.0.1"])(
    "%s is private",
    (ip) => expect(isPrivateAddress(ip)).toBe(true),
  );
  test.each(["93.184.216.34", "8.8.8.8", "2606:4700::1111"])("%s is public", (ip) => expect(isPrivateAddress(ip)).toBe(false));
});

describe("htmlToText", () => {
  test("turns HTML, including entity-escaped HTML, into readable lines", () => {
    expect(htmlToText("&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Node.js&lt;/li&gt;&lt;/ul&gt;")).toBe("Build & ship\n- Node.js");
    expect(htmlToText("<script>x()</script><h2>Role</h2><p>Hi&nbsp;there</p>")).toBe("Role\nHi there");
  });
});

describe("fetchJobPosting", () => {
  test("reads a Greenhouse job from its public API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ title: "SDE Intern", company_name: "Acme", location: { name: "Remote" }, content: `&lt;p&gt;${LONG}&lt;/p&gt;` }));
    vi.stubGlobal("fetch", fetchMock);
    const p = await fetchJobPosting("https://boards.greenhouse.io/acme/jobs/1");
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://boards-api.greenhouse.io/v1/boards/acme/jobs/1");
    expect(p).toMatchObject({ title: "SDE Intern", company: "Acme", source: "greenhouse" });
    expect(p.text).toContain("Location: Remote");
  });

  test("reads a Lever job, including its lists", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ text: "Backend Intern", descriptionPlain: LONG, lists: [{ text: "Requirements", content: "<li>Go</li>" }], categories: { location: "Bengaluru" } })));
    const p = await fetchJobPosting("https://jobs.lever.co/acme/abc");
    expect(p.text).toContain("Requirements\n- Go");
  });

  test("accepts a short description from an official API (Lever)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ text: "Software Engineer Intern", descriptionPlain: "Build features in Node.js and React for our hiring platform. Remote, 6 months, paid.", categories: {} })));
    const p = await fetchJobPosting("https://jobs.lever.co/acme/abc");
    expect(p.text).toContain("Build features in Node.js");
  });

  test("reads one Ashby posting through the job page endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ data: { jobPosting: { id: "j1", title: "Backend Developer", descriptionHtml: `<p>${LONG}</p>`, locationName: "Kuala Lumpur" } } }));
    vi.stubGlobal("fetch", fetchMock);
    const p = await fetchJobPosting("https://jobs.ashbyhq.com/acme/j1");
    expect(p).toMatchObject({ title: "Backend Developer", source: "ashby" });
    expect(String(fetchMock.mock.calls[0][0])).toContain("jobs.ashbyhq.com/api/non-user-graphql");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("falls back to the Ashby board API when the job page endpoint has nothing", async () => {
    const board = { jobs: [{ id: "other" }, { id: "j1", title: "SWE", descriptionPlain: LONG, location: "India", isRemote: true }] };
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: URL) => (String(url).includes("graphql") ? json({ data: { jobPosting: null } }) : json(board))));
    const p = await fetchJobPosting("https://jobs.ashbyhq.com/acme/j1");
    expect(p).toMatchObject({ title: "SWE", source: "ashby" });
  });

  test("reads the JSON-LD JobPosting on a careers page", async () => {
    const ld = { "@context": "https://schema.org", "@type": "JobPosting", title: "Platform Intern", description: `<p>${LONG}</p>`, hiringOrganization: { name: "Acme" } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(html(`<html><head><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>nav</body></html>`)));
    const p = await fetchJobPosting("https://careers.acme.com/jobs/1");
    expect(p).toMatchObject({ title: "Platform Intern", company: "Acme" });
  });

  test("refuses LinkedIn with a clear message and never fetches it", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchJobPosting("https://www.linkedin.com/jobs/view/1")).rejects.toThrow(LINKEDIN_MESSAGE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("blocks a host that resolves to a private address (SSRF)", async () => {
    dns.addresses = [{ address: "169.254.169.254" }];
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchJobPosting("https://metadata.attacker.example/")).rejects.toThrow("isn't a public web page");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("re-checks every redirect, so a public page can't bounce us into a private one", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: "http://127.0.0.1/admin" } })));
    await expect(fetchJobPosting("https://careers.acme.com/jobs/1")).rejects.toThrow("isn't a public web page");
  });

  test("asks for pasted text when the page has no real description", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(html("<html><body>Sign in to continue</body></html>")));
    await expect(fetchJobPosting("https://careers.acme.com/jobs/1")).rejects.toThrow("paste it instead");
  });

  test("explains a closed job", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("gone", { status: 404 })));
    await expect(fetchJobPosting("https://boards.greenhouse.io/acme/jobs/1")).rejects.toThrow("still open");
  });
});
