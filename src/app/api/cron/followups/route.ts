import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { kitSchema } from "@/lib/kit";
import { buildReminderEmail, sendEmail, type ReminderDay } from "@/lib/reminders";
import { createAdminClient } from "@/lib/supabase/server";
import { DAY } from "@/lib/tracker";

export const runtime = "nodejs";
export const maxDuration = 60;

const BATCH = 50;

const STAGES: { day: ReminderDay; status: string; column: "reminder_day3_sent_at" | "reminder_day7_sent_at" }[] = [
  { day: 3, status: "sent", column: "reminder_day3_sent_at" },
  { day: 7, status: "followed_up", column: "reminder_day7_sent_at" },
];

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

// Runs once a day (vercel.json). Emails users whose follow-up is due, once per kit and stage.
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) return NextResponse.json({ error: "NEXT_PUBLIC_APP_URL is not set" }, { status: 500 });

  const admin = createAdminClient();
  const result = { sent: 0, skipped: 0, failed: 0 };

  for (const stage of STAGES) {
    const dueBefore = new Date(Date.now() - stage.day * DAY).toISOString();
    const { data: due, error } = await admin
      .from("kits")
      .select("id, user_id, output")
      .eq("status", stage.status)
      .lte("sent_at", dueBefore)
      .is(stage.column, null)
      .limit(BATCH);
    if (error) {
      console.error("reminders: query failed", error);
      return NextResponse.json({ error: "query failed" }, { status: 500 });
    }

    for (const row of due ?? []) {
      const kit = kitSchema.safeParse(row.output);
      const { data: profile } = await admin.from("profiles").select("email").eq("id", row.user_id).maybeSingle();
      if (!kit.success || !profile?.email) {
        result.skipped++;
        continue;
      }

      // Claim the reminder first, so two overlapping runs can't both send it.
      const { data: claimed } = await admin
        .from("kits")
        .update({ [stage.column]: new Date().toISOString() })
        .eq("id", row.id)
        .is(stage.column, null)
        .select("id");
      if (!claimed?.length) {
        result.skipped++;
        continue;
      }

      const ok = await sendEmail({ to: profile.email, email: buildReminderEmail({ appUrl, kitId: row.id, kit: kit.data, day: stage.day }) });
      if (ok) {
        result.sent++;
      } else {
        // Release the claim so tomorrow's run tries again.
        await admin.from("kits").update({ [stage.column]: null }).eq("id", row.id);
        result.failed++;
      }
    }
  }

  return NextResponse.json(result);
}
