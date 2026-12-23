/* Paid flow in a real Chrome: sign in, make a kit, buy the ₹99 pack with Stripe's test card,
 * check Pro unlocked, create the tailored resume and download both PDFs.
 * Needs: npm run dev, `stripe listen --events checkout.session.completed --forward-to localhost:3000/api/stripe/webhook`,
 * and a free test user: E2E_EMAIL=... E2E_PASSWORD=... npm run test:e2e:stripe
 */
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script */
const path = require("path");
const puppeteer = require("puppeteer-core");
const OUT = path.join(__dirname, "out");
require("fs").mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = process.env.BASE_URL || "http://localhost:3000";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clickText = async (page, text, sel = "button,a") => {
  for (const el of await page.$$(sel)) if ((await page.evaluate((e) => e.innerText.trim(), el)).includes(text)) return el.click();
  throw new Error("not found: " + text);
};
const waitText = (page, t, timeout = 15000) => page.waitForFunction((x) => document.body.innerText.toLowerCase().includes(x.toLowerCase()), { timeout }, t);

const RESUME = `Riya Sharma
B.Tech Computer Science, 2027 | riya.sharma@example.com
EXPERIENCE
Backend Intern, PayLane (fintech), Jun 2026 - Dec 2026
- Built payment provider integrations in Node.js with request signing and idempotent retries.
- Added Redis-based locking to a cron worker so a payout batch could never run twice.
- Wrote 40+ unit tests for the settlement service using Jest.
PROJECTS
RateGuard: distributed rate limiter in Go using Redis and Lua scripts.
SKILLS
Node.js, TypeScript, Go, PostgreSQL, Redis, Docker`;
const JD = "Coinbook is hiring a Software Engineer Intern (Backend), Bengaluru. Build and scale the APIs behind our payments ledger. Must have Node.js or Go, SQL databases, idempotency and retries. Nice to have Redis and Kafka.";

let PAGE = null;
(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: "new" });
  const p = await b.newPage();
  PAGE = p;
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.setViewport({ width: 1440, height: 900 });
  const step = (s) => console.log("·", s);

  await p.goto(BASE, { waitUntil: "networkidle0" });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: "networkidle0" });
  await p.click('[data-testid="header-sign-in"]');
  await p.waitForSelector('[role="dialog"] input[type="email"]');
  await p.type('input[type="email"]', process.env.E2E_EMAIL);
  await p.type('input[type="password"]', process.env.E2E_PASSWORD);
  await p.click('[role="dialog"] form button[type="submit"]');
  await waitText(p, "Generate my kit");
  step("signed in");

  await clickText(p, "Paste the text instead"); await sleep(200);
  await p.type("textarea", RESUME); await clickText(p, "Done"); await sleep(200);
  await clickText(p, "Paste the text instead"); await sleep(200);
  await p.type("textarea", JD); await clickText(p, "Done"); await sleep(200);
  await clickText(p, "Generate my kit");
  const r = await p.waitForFunction(() => document.body.innerText.includes("Mark as sent") ? "ok" : document.querySelector('[role="alert"]')?.textContent || null, { timeout: 120000 });
  if ((await r.jsonValue()) !== "ok") throw new Error("generate failed: " + (await r.jsonValue()));
  await sleep(700);
  await p.screenshot({ path: OUT + "/s1-result-free.png" });
  const inputsCleared = await p.evaluate(() => localStorage.getItem("jobkit.resume") === "" && localStorage.getItem("jobkit.draftJd") === "");
  step("kit generated; inputs cleared in storage: " + inputsCleared);

  await clickText(p, "Unlock PDFs");
  await waitText(p, "Apply with a resume made for each job");
  await p.screenshot({ path: OUT + "/s2-paywall.png" });
  await Promise.all([p.waitForNavigation({ timeout: 30000 }), clickText(p, "Get 20 kits")]);
  step("on " + new URL(p.url()).host);

  await sleep(5000);
  await p.screenshot({ path: OUT + "/s3-checkout.png" });
  // Stripe's card fields live inside iframes: find the frame that holds each input.
  const findInFrames = async (selectors) => {
    for (const f of p.frames()) {
      for (const sel of selectors) {
        const el = await f.$(sel).catch(() => null);
        if (el) return el;
      }
    }
    return null;
  };
  const fill = async (selectors, value) => {
    const el = await findInFrames(selectors);
    if (!el) throw new Error("field not found: " + selectors.join(" | "));
    await el.click();
    await el.type(value, { delay: 15 });
  };
  await fill(["input[name=cardnumber]", "input[name=number]", "#cardNumber", "input[autocomplete=cc-number]"], "4242424242424242");
  await fill(["input[name=exp-date]", "input[name=expiry]", "#cardExpiry", "input[autocomplete=cc-exp]"], "1234");
  await fill(["input[name=cvc]", "#cardCvc", "input[autocomplete=cc-csc]"], "123");
  const name = await findInFrames(["#billingName", "input[name=billingName]", "input[autocomplete=cc-name]", "input[name=name]"]);
  if (name) { await name.click(); await name.type("Riya Sharma"); }
  const zip = await findInFrames(["#billingPostalCode", "input[name=postalCode]", "input[autocomplete=postal-code]"]);
  if (zip) { await zip.click(); await zip.type("560001"); }
  await p.screenshot({ path: OUT + "/s3b-filled.png" });
  let submit = null;
  for (const f of p.frames()) {
    for (const el of await f.$$("button").catch(() => [])) {
      const t = ((await f.evaluate((e) => e.innerText, el).catch(() => "")) || "").replace(/\s+/g, " ").trim();
      const testid = await f.evaluate((e) => e.getAttribute("data-testid") || e.className || "", el).catch(() => "");
      if (!submit && (t === "Pay" || t.startsWith("Pay ₹")) && !/link/i.test(String(testid))) submit = el;
    }
  }
  if (!submit) throw new Error("Pay button not found");
  await Promise.all([p.waitForNavigation({ timeout: 90000 }), submit.click()]);
  step("back on " + p.url());
  await sleep(4000); // webhook via stripe listen
  await p.reload({ waitUntil: "networkidle0" });
  await p.screenshot({ path: OUT + "/s4-after-pay.png" });

  // Account menu should now say PRO.
  await p.click('button[aria-label="Account menu"]');
  await sleep(300);
  const menu = await p.evaluate(() => document.querySelector('[role="menu"]')?.innerText || "");
  step("account menu: " + menu.replace(/\s+/g, " "));
  await p.screenshot({ path: OUT + "/s5-menu.png" });
  await p.keyboard.press("Escape");

  // Open the kit from the tracker and make the PDFs.
  await p.goto(`${BASE}/tracker`, { waitUntil: "networkidle0" });
  await p.screenshot({ path: OUT + "/s6-tracker.png" });
  await clickText(p, "View kit", "a");
  await waitText(p, "All applications");
  await clickText(p, "Create my tailored resume");
  await waitText(p, "Resume PDF", 90000);
  await sleep(500);
  await p.screenshot({ path: OUT + "/s7-kit-pro.png" });
  const pdfs = await p.evaluate(async () => {
    const links = [...document.querySelectorAll('a[href*="/pdf/"]')].map((a) => a.getAttribute("href"));
    const out = [];
    for (const href of links) {
      const res = await fetch(href);
      const buf = new Uint8Array(await res.arrayBuffer());
      out.push({ href, status: res.status, type: res.headers.get("content-type"), disposition: res.headers.get("content-disposition"), magic: String.fromCharCode(...buf.slice(0, 5)), bytes: buf.length });
    }
    return out;
  });
  step("pdfs: " + JSON.stringify(pdfs));

  // Status menu works.
  await p.click('button[aria-label^="Status:"]');
  await sleep(300);
  await p.screenshot({ path: OUT + "/s8-status-menu.png" });
  await clickText(p, "Sent", "button[role=option]");
  await sleep(1500);
  step("status now: " + (await p.$eval('button[aria-label^="Status:"]', (e) => e.getAttribute("aria-label"))));

  console.log(errs.length ? "browser errors: " + errs.join(" | ") : "no browser errors");
  await b.close();
})().catch(async (e) => {
  console.error("FAILED", e.message);
  if (PAGE) { await PAGE.screenshot({ path: OUT + "/s-FAIL.png" }).catch(() => {}); console.error("url:", PAGE.url()); }
  process.exit(1);
});
