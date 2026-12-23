import type { Kit } from "./kit";

// A fictional candidate and job, used for the "See an example" demo. Visitors see
// a real result before signing in, and it costs no model call.

export const SAMPLE_RESUME = `Riya Sharma
B.Tech Computer Science, 2027 | riya.sharma@example.com

EXPERIENCE
Backend Intern, PayLane (fintech), Jun 2026 - Dec 2026
- Built payment provider integrations in Node.js with request signing and idempotent retries.
- Added Redis-based locking to a cron worker so a payout batch could never run twice.
- Wrote 40+ unit tests for the settlement service using Jest.

PROJECTS
RateGuard: distributed rate limiter in Go using Redis and Lua scripts.
ShelfScan: Next.js app that checks websites for accessibility issues with axe-core.

SKILLS
Node.js, TypeScript, Go, PostgreSQL, MySQL, Redis, Docker, REST APIs`;

export const SAMPLE_JD = `Coinbook is hiring a Software Engineer Intern (Backend), Bengaluru.

You will build and scale the APIs behind our payments ledger.
Must have: Node.js or Go, SQL databases, understanding of idempotency and retries.
Nice to have: Redis, Kafka, experience with financial systems.
6-month internship, open to 2027 graduates.`;

export const SAMPLE_KIT: Kit = {
  company: "Coinbook",
  role: "Software Engineer Intern (Backend)",
  matchScore: 86,
  matchedSkills: ["Node.js", "Go", "PostgreSQL", "MySQL", "Idempotency", "Retries", "Redis"],
  missingSkills: ["Kafka"],
  bullets: [
    {
      text: "Built payment provider integrations in Node.js with request signing and idempotent retries, the same guarantees a payments ledger needs.",
      source: "Built payment provider integrations in Node.js with request signing and idempotent retries.",
    },
    {
      text: "Used Redis locking in a cron worker so a payout batch could never run twice.",
      source: "Added Redis-based locking to a cron worker so a payout batch could never run twice.",
    },
    {
      text: "Wrote 40+ Jest unit tests for a settlement service.",
      source: "Wrote 40+ unit tests for the settlement service using Jest.",
    },
  ],
  coldEmail: {
    subject: "Backend intern who has shipped idempotent payment flows",
    body: `Hi Coinbook team,

I saw you're hiring a Software Engineer Intern (Backend) to build the APIs behind your payments ledger. A ledger lives or dies on correctness, and that is exactly the kind of backend work I enjoy.

What I'd bring:
- Idempotency and retries: at PayLane, a fintech, I built payment provider integrations in Node.js with request signing and idempotent retries.
- Safe background jobs: I added Redis-based locking to a cron worker so a payout batch could never run twice.
- Tested code: I wrote 40+ unit tests for the settlement service using Jest.

Would you be open to a 15-minute call this week? My resume is attached.

Thanks,
Riya Sharma`,
  },
  linkedinNote:
    "Hi! I'm Riya, a 2027 CS student who built idempotent payment integrations in Node.js at a fintech. Coinbook's backend intern role fits that closely. I'd love to connect and learn more.",
  referralNote: `Hi! I'm Riya, a 2027 CS student, and I noticed you work at Coinbook.

I'm applying for the Software Engineer Intern (Backend) role on the payments ledger team, and I think my background fits it well:
- At PayLane, a fintech, I built payment provider integrations in Node.js with request signing and idempotent retries.
- I added Redis-based locking to a cron worker so a payout batch could never run twice.
- I built RateGuard, a distributed rate limiter in Go using Redis and Lua scripts.

Would you be comfortable referring me? I can send my resume and a short summary, so it takes you a minute.

Thank you either way!
Riya`,
  whyCompany: `Coinbook is building the APIs behind a payments ledger, the part of a fintech product where correctness matters most. A ledger has to be right every single time, retries can't double-pay, and that is the kind of engineering problem I want to spend my time on. Working on it as an intern would teach me how money systems are designed and scaled.

My internship at PayLane was close to this work. I built payment provider integrations in Node.js with request signing and idempotent retries, and I added Redis-based locking so a payout batch could never run twice. I'd bring that care for failure cases, plus the testing habit from writing 40+ unit tests for a settlement service.`,
  followUps: [
    {
      day: 3,
      subject: "Re: Backend intern who has shipped idempotent payment flows",
      body: `Hi, just following up on my note about the Software Engineer Intern (Backend) role.

One thing I didn't mention: I also built RateGuard, a distributed rate limiter in Go using Redis and Lua scripts, which taught me how to keep shared state correct across many instances. That feels relevant to scaling ledger APIs.

Happy to share more or walk through any of it on a short call. Thanks for your time!

Riya`,
    },
    {
      day: 7,
      subject: "Re: Backend intern who has shipped idempotent payment flows",
      body: `Hi, one last follow-up on the Backend Intern role at Coinbook.

I'm still very interested and available for the 6-month internship. If it helps, I'm happy to do a short call or a take-home task so you can see how I work.

Thanks again, and no worries if the timing isn't right.

Riya`,
    },
  ],
  coverLetter: `Dear Coinbook team,

I'm applying for the Software Engineer Intern (Backend) role. Your job post describes building and scaling the APIs behind a payments ledger, where idempotency and retries are must-haves. That is exactly the kind of work I spent my internship on, and I'd like to keep doing it on a product people trust with their money.

You ask for Node.js and a solid understanding of idempotency and retries. At PayLane, a fintech, I built payment provider integrations in Node.js with request signing and idempotent retries, so a request that times out can be sent again without paying anyone twice. Getting that right meant thinking through every failure path, not just the happy one.

You also want comfort with SQL databases and, ideally, Redis. I added Redis-based locking to a cron worker so a payout batch could never run twice, even when two workers started at once, and I wrote 40+ unit tests for the settlement service using Jest. Outside work I built RateGuard, a distributed rate limiter in Go using Redis and Lua scripts, which taught me how to keep shared state correct across many instances.

I'd love to bring this care for correctness to Coinbook's ledger. I'm available for the 6-month internship and happy to walk you through any of this work on a call.

Sincerely,
Riya Sharma`,
};
