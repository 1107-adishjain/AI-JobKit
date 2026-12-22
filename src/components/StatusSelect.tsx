"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "followed_up", label: "Followed up" },
  { value: "replied", label: "Replied" },
  { value: "rejected", label: "Rejected" },
];

export function StatusSelect({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [saving, setSaving] = useState(false);

  async function change(next: string) {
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
    <select
      value={value}
      disabled={saving}
      onChange={(e) => change(e.target.value)}
      aria-label="Application status"
      className="rounded-md border border-border bg-surface px-2 py-1 text-sm"
    >
      {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
    </select>
  );
}
