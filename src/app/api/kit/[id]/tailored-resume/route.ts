import { NextResponse } from "next/server";
import { z } from "zod";
import { getAccount } from "@/lib/account";
import { KitGenerationError, ModelUnavailableError } from "@/lib/ai";
import { tailoredResumeSchema } from "@/lib/resume";
import { generateTailoredResume } from "@/lib/resume-generator";
import { createAdminClient, createUserClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const bodySchema = z.object({ resume: z.string().trim().min(200).max(15000) });

// Creates (once) and returns the tailored resume for a kit. Pro only.
// The resume text comes from the browser: we never store the original resume.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const account = await getAccount(supabase, user.id);
  if (!account.isPro) {
    return NextResponse.json({ error: "Tailored resumes are part of any paid pack.", code: "NOT_PRO" }, { status: 403 });
  }

  // RLS: only the owner's kit comes back.
  const { data: kit } = await supabase.from("kits").select("id, job_description, tailored_resume, output").eq("id", id).maybeSingle();
  if (!kit) return NextResponse.json({ error: "Kit not found." }, { status: 404 });

  const cached = tailoredResumeSchema.safeParse(kit.tailored_resume);
  if (kit.tailored_resume && cached.success) return NextResponse.json({ resume: cached.data });

  // Prefer the resume saved with the kit; fall back to what this browser sends.
  const stored = (kit.output as { sourceResume?: unknown } | null)?.sourceResume;
  const sent = await request.json().catch(() => null);
  const body = bodySchema.safeParse(typeof stored === "string" && stored.trim().length >= 200 ? { resume: stored } : sent);
  if (!body.success) {
    return NextResponse.json({ error: "Upload your resume again on this device, then try once more.", code: "NEED_RESUME" }, { status: 400 });
  }

  try {
    const tailored = await generateTailoredResume(body.data.resume, kit.job_description);
    // Users can't write this column (see migration), so the server saves it.
    const { error } = await createAdminClient().from("kits").update({ tailored_resume: tailored }).eq("id", id).eq("user_id", user.id);
    if (error) console.error("saving tailored resume failed", error);
    return NextResponse.json({ resume: tailored });
  } catch (error) {
    console.error("tailored resume failed", error);
    const message = error instanceof ModelUnavailableError
      ? "Our AI provider is busy right now. Please try again in a minute."
      : error instanceof KitGenerationError
        ? "We couldn't match your resume to this job closely enough to tailor it."
        : "Something went wrong. Please try again.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
