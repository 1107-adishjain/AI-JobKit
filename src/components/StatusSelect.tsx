"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";

const STATUSES = [
  { value: "draft", label: "Draft", dot: "bg-muted", pill: "border-border text-muted" },
  { value: "sent", label: "Sent", dot: "bg-accent", pill: "border-accent/40 bg-accent-soft text-accent" },
  { value: "followed_up", label: "Followed up", dot: "bg-warn", pill: "border-warn/40 bg-warn-soft text-warn" },
  { value: "replied", label: "Replied", dot: "bg-good", pill: "border-good/40 bg-good-soft text-good" },
  { value: "rejected", label: "Rejected", dot: "bg-danger", pill: "border-danger/40 bg-danger-soft text-danger" },
];

// A coloured status pill that opens a small menu. Saves straight to the kit (RLS: owner only).
export function StatusSelect({ id, status, align = "left" }: { id: string; status: string; align?: "left" | "right" }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = STATUSES.find((s) => s.value === value) ?? STATUSES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function change(next: string) {
    setOpen(false);
    if (next === value) return;
    const previous = value;
    setValue(next);
    setSaving(true);
    // sent_at starts the follow-up clock, so set it only the first time a kit is sent.
    const patch: Record<string, string> = { status: next };
    if (next === "sent" && previous === "draft") patch.sent_at = new Date().toISOString();
    const { error } = await createBrowserSupabase().from("kits").update(patch).eq("id", id);
    setSaving(false);
    if (error) setValue(previous);
    else router.refresh();
  }

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={saving}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Status: ${current.label}. Change status`}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium disabled:opacity-60 ${current.pill}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${current.dot}`} />
        {current.label}
        <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul role="listbox" className={`animate-fade-in absolute ${align === "right" ? "right-0" : "left-0"} top-9 z-30 w-44 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-2xl`}>
          {STATUSES.map((s) => (
            <li key={s.value}>
              <button
                role="option"
                aria-selected={s.value === value}
                onClick={() => change(s.value)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2"
              >
                <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                <span className="flex-1">{s.label}</span>
                {s.value === value && <Check size={14} className="text-muted" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
