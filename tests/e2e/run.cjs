/* End-to-end check in a real Chrome against a running app (npm run dev).
 *
 *   npm run test:e2e
 *   BASE_URL=https://jobkit.vercel.app npm run test:e2e
 *   E2E_EMAIL=... E2E_PASSWORD=... npm run test:e2e   # also runs the signed-in flow (generates 1 kit)
 *
 * CHROME_PATH defaults to the macOS Chrome location. Screenshots go to tests/e2e/out/.
 */
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script, run without a build step */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = path.join(__dirname, "out");
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
let currentPage = null;
async function step(name, fn) {
  try {
    await fn();
    results.push(["PASS", name]);
  } catch (e) {
    results.push(["FAIL", `${name}: ${e.message}`]);
    // Keep a picture of the failure.
    if (currentPage) await currentPage.screenshot({ path: path.join(OUT, `FAIL-${results.length}.png`) }).catch(() => {});
  }
}
// Smooth scrolling (e.g. after opening a kit) moves buttons while they are
// being clicked; wait until the page has stopped scrolling first.
async function scrollIdle(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = -1, still = 0;
        const tick = () => {
          still = window.scrollY === last ? still + 1 : 0;
          last = window.scrollY;
          if (still >= 5) resolve();
          else requestAnimationFrame(tick);
        };
        tick();
      }),
  );
}
async function clickText(page, text, selector = "button,a") {
  await scrollIdle(page);
  const els = await page.$$(selector);
  const texts = await Promise.all(els.map((el) => page.evaluate((e) => e.innerText.replace(/\s+/g, " ").trim(), el)));
  // Prefer an exact match ("Back"), then a partial one ("Paste the text instead").
  let i = texts.findIndex((t) => t === text);
  if (i < 0) i = texts.findIndex((t) => t.includes(text));
  if (i < 0) throw new Error(`no ${selector} with text "${text}"`);
  await els[i].click();
}
const bodyHas = (page, text) => page.evaluate((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), text);
async function expectText(page, text, timeout = 5000) {
  await page.waitForFunction((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), { timeout }, text);
}

const RESUME = `Riya Sharma
B.Tech Computer Science, 2027 | riya.sharma@example.com
EXPERIENCE
Backend Intern, PayLane (fintech), Jun 2026 - Dec 2026
- Built payment provider integrations in Node.js with request signing and idempotent retries.
- Added Redis-based locking to a cron worker so a payout batch could never run twice.
- Wrote 40+ unit tests for the settlement service using Jest.
SKILLS
Node.js, TypeScript, Go, PostgreSQL, Redis, Docker`;
const JD = "Coinbook is hiring a Software Engineer Intern (Backend), Bengaluru. Build and scale the APIs behind our payments ledger. Must have Node.js or Go, SQL databases, idempotency and retries. Nice to have Redis and Kafka.";

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new" });
  const page = await browser.newPage();
  currentPage = page;
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width: 1440, height: 900 });

  await step("home loads with the 3-step flow and pricing", async () => {
    await page.goto(BASE, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "networkidle0" });
    for (const t of ["Your resume", "The job description", "Get your kit", "What you get", "How it works", "Pricing"]) {
      if (!(await bodyHas(page, t))) throw new Error(`missing "${t}"`);
    }
    await page.screenshot({ path: path.join(OUT, "home.png"), fullPage: true });
  });

  await step("sign-in modal opens fully on screen and switches to sign-up", async () => {
    await page.click('[data-testid="header-sign-in"]');
    await expectText(page, "Continue with Google");
    const box = await page.$eval('[role="dialog"] > div', (el) => el.getBoundingClientRect().toJSON());
    if (box.top < 0 || box.bottom > 900) throw new Error(`modal off screen: top ${box.top}, bottom ${box.bottom}`);
    await clickText(page, "Create an account");
    await expectText(page, "Create your account");
    await page.keyboard.press("Escape");
    await sleep(300);
  });

  await step("pricing buy buttons ask a signed-out user to sign in", async () => {
    await page.click('[data-testid="buy-starter"]');
    await expectText(page, "Sign in first, then pick your pack.");
    await page.keyboard.press("Escape");
    await sleep(300);
  });

  await step("light mode toggles and remembers the choice", async () => {
    await page.click('button[aria-label="Switch to light mode"]');
    const dark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    if (dark) throw new Error("still dark after toggle");
    await page.screenshot({ path: path.join(OUT, "home-light.png") });
    await page.reload({ waitUntil: "networkidle0" });
    if (await page.evaluate(() => document.documentElement.classList.contains("dark"))) throw new Error("theme not remembered");
    await page.click('button[aria-label="Switch to dark mode"]');
  });

  await step("example kit opens with the Pro card and can go back", async () => {
    await clickText(page, "See an example");
    await expectText(page, "Example for a sample candidate");
    await expectText(page, "Resume and cover letter for this job, as PDFs");
    await clickText(page, "Referral ask");
    await expectText(page, "Would you be comfortable referring me?");
    await page.screenshot({ path: path.join(OUT, "example.png") });
    await clickText(page, "Back");
    await page.waitForSelector('input[type="url"]', { timeout: 5000 });
  });

  await step("a LinkedIn job link is refused with the paste-instead message", async () => {
    await page.waitForSelector('input[type="url"]', { timeout: 5000 });
    await page.type('input[type="url"]', "https://www.linkedin.com/jobs/view/123/");
    await page.click('input[type="url"] ~ button[type="submit"]');
    await expectText(page, "LinkedIn links can't be read automatically", 10000);
  });

  await step("generate asks a signed-out user to sign in", async () => {
    await clickText(page, "Paste the text instead");
    await page.type("textarea", RESUME);
    await clickText(page, "Done");
    await clickText(page, "Paste the text instead");
    await page.type("textarea", JD);
    await clickText(page, "Done");
    await clickText(page, "Sign in & generate");
    await expectText(page, "Sign in to generate");
    await page.keyboard.press("Escape");
  });

  if (process.env.E2E_EMAIL && process.env.E2E_PASSWORD) {
    await step("signed in: generate a kit, mark it sent, see it in the tracker", async () => {
      await page.click('[data-testid="header-sign-in"]');
      await page.waitForSelector('[role="dialog"] input[type="email"]', { timeout: 5000 });
      await page.type('input[type="email"]', process.env.E2E_EMAIL);
      await page.type('input[type="password"]', process.env.E2E_PASSWORD);
      await page.click('[role="dialog"] form button[type="submit"]');
      await expectText(page, "Generate my kit", 15000);
      if (await page.$('[role="alert"]')) throw new Error("an old error is still on screen before generating");
      await clickText(page, "Generate my kit");
      // Fail fast on an error message instead of waiting out the timeout.
      const outcome = await page.waitForFunction(
        () => (document.body.innerText.includes("Mark as sent") ? "ok" : document.querySelector('[role="alert"]')?.textContent || null),
        { timeout: 90000 },
      );
      const value = await outcome.jsonValue();
      if (value !== "ok") throw new Error(`generation failed: ${value}`);
      await page.screenshot({ path: path.join(OUT, "result.png") });
      await clickText(page, "Mark as sent");
      await expectText(page, "Added to tracker");
      await clickText(page, "Open tracker");
      await expectText(page, "Your applications", 10000);
      await clickText(page, "View kit", "a");
      await expectText(page, "All applications", 10000);
      await sleep(600); // let the fade-in finish
      await page.screenshot({ path: path.join(OUT, "kit-page.png") });
    });
  }

  await step("mobile layout renders without errors", async () => {
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(BASE, { waitUntil: "networkidle0" });
    await page.screenshot({ path: path.join(OUT, "mobile.png"), fullPage: true });
  });

  await step("no uncaught browser errors", async () => {
    if (errors.length) throw new Error(errors.join(" | "));
  });

  await browser.close();
  for (const [status, name] of results) console.log(`${status}  ${name}`);
  const failed = results.filter(([s]) => s === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed · screenshots in ${OUT}`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
