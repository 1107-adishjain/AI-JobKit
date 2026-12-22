import { NextResponse } from "next/server";
import { getAccount } from "@/lib/account";
import { kitSchema } from "@/lib/kit";
import { coverLetterPdf, pdfFileName, resumePdf } from "@/lib/pdf";
import { tailoredResumeSchema } from "@/lib/resume";
import { createUserClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Downloads: /api/kit/<id>/pdf/resume and /api/kit/<id>/pdf/cover-letter. Pro only.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; doc: string }> }) {
  const { id, doc } = await params;
  if (doc !== "resume" && doc !== "cover-letter") return NextResponse.json({ error: "Unknown document" }, { status: 404 });

  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!(await getAccount(supabase, user.id)).isPro) {
    return NextResponse.json({ error: "PDF downloads are part of any paid pack.", code: "NOT_PRO" }, { status: 403 });
  }

  const { data: row } = await supabase.from("kits").select("output, tailored_resume").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Kit not found." }, { status: 404 });

  const kit = kitSchema.safeParse(row.output);
  const tailored = row.tailored_resume ? tailoredResumeSchema.safeParse(row.tailored_resume) : null;
  if (!kit.success) return NextResponse.json({ error: "Kit not found." }, { status: 404 });

  let bytes: Uint8Array;
  let name: string;
  if (doc === "resume") {
    if (!tailored?.success) return NextResponse.json({ error: "Create the tailored resume first.", code: "NO_RESUME" }, { status: 409 });
    bytes = await resumePdf(tailored.data);
    name = pdfFileName([tailored.data.name, kit.data.company], "Resume");
  } else {
    const header = tailored?.success ? { name: tailored.data.name, contact: tailored.data.contact } : undefined;
    bytes = await coverLetterPdf(kit.data.coverLetter, header);
    name = pdfFileName([header?.name ?? "", kit.data.company], "Cover_Letter");
  }

  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
