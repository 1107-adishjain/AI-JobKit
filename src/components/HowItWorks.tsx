"use client";

import { useEffect, useRef } from "react";

// One application, start to finish, on a real clock. Rows reveal as you scroll.
const ROWS = [
  { at: "0:00", title: "Drop your resume", detail: "resume.pdf", note: "Read once, never stored as a file." },
  { at: "0:05", title: "Paste the job link", detail: "jobs.lever.co/coinbook/backend-intern", note: "Greenhouse, Lever, Ashby and most careers pages. Or paste the text." },
  { at: "0:20", title: "Your kit is ready", detail: "86 / 100 · 7 pieces", note: "Every line comes from your resume. Copy what you need." },
  { at: "Day 0", title: "Send it, mark it sent", detail: "tracker: Sent", note: "The application moves to your tracker with its next step." },
  { at: "Day 3", title: "We email you", detail: "\u201cFollow-up due: Coinbook\u201d", note: "The follow-up is written and waiting. One click updates the status." },
  { at: "Day 7", title: "Last nudge", detail: "then Replied or Closed", note: "No more reminders after this one." },
];

export function HowItWorks() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const rows = list.current?.querySelectorAll("li") ?? [];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("is-in")),
      { threshold: 0.3 },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="how-title" className="grid gap-x-14 gap-y-10 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="label">How it works</p>
        <h2 id="how-title" className="display mt-3 text-4xl sm:text-5xl">From job post to follow-up.</h2>
        <p className="mt-4 max-w-[40ch] text-[15px] leading-7 text-muted">About twenty seconds of your time to start. The reminders handle the week after.</p>
      </div>
      <ol ref={list} className="lg:col-span-8">
        {ROWS.map((r, i) => (
          <li
            key={r.at}
            style={{ transitionDelay: `${(i % 3) * 60}ms` }}
            className="reveal grid grid-cols-[4.5rem_1fr] gap-4 border-t border-border py-6 last:border-b sm:grid-cols-[5.5rem_1fr_auto] sm:items-baseline"
          >
            <span className="font-mono text-sm text-muted">{r.at}</span>
            <div>
              <h3 className="text-[17px] font-medium tracking-[-0.01em]">{r.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">{r.note}</p>
            </div>
            <span className="col-start-2 truncate font-mono text-xs text-muted sm:col-start-3 sm:max-w-[16rem] sm:text-right">{r.detail}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
