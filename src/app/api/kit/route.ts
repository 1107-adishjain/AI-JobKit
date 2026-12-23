import { NextResponse } from "next/server";
import { kitInputSchema } from "@/lib/kit";
import { generateKit, KitGenerationError, ModelUnavailableError } from "@/lib/gemini";
import { createAdminClient, createUserClient } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function POST(request: Request) {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to generate your kit." }, { status: 401 });
  }

  const parsed = kitInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  // Take the credit BEFORE calling the model. Done atomically, so two tabs
  // can't both spend the last credit.
  const admin = createAdminClient();
  const { data: remaining, error: creditError } = await admin.rpc("consume_credit", { p_user: user.id });
  if (creditError) {
    console.error("consume_credit failed", creditError);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
  if (remaining === null) {
    return NextResponse.json({ error: "You're out of kits.", code: "NO_CREDITS" }, { status: 402 });
  }

  try {
    const kit = await generateKit(parsed.data);
    const { data: saved, error: saveError } = await supabase
      .from("kits")
      .insert({
        user_id: user.id,
        company: kit.company,
        role: kit.role,
        job_description: parsed.data.jobDescription,
        // The resume text rides along with the kit (never the file), so the tailored
        // resume PDF can be made later even after the form is cleared.
        output: { ...kit, sourceResume: parsed.data.resume },
      })
      .select("id")
      .single();
    if (saveError) console.error("saving kit failed", saveError);

    return NextResponse.json({ kit, kitId: saved?.id ?? null, credits: remaining });
  } catch (error) {
    // The user got nothing, so give the credit back.
    await admin.rpc("refund_credit", { p_user: user.id });
    console.error("kit generation failed", error);
    const message = error instanceof ModelUnavailableError || (error instanceof Error && error.name === "TimeoutError")
      ? "Our AI provider is busy right now. Please try again in a minute. Your credit was refunded."
      : error instanceof KitGenerationError
        ? "We couldn't build a reliable kit from that. Check that the resume and job description are complete, then try again. Your credit was refunded."
        : "Something went wrong. Your credit was refunded.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
