import { NextResponse } from "next/server";
import { fetchJobPosting, JobLinkError } from "@/lib/jd-url";

export const runtime = "nodejs";

// Reads a job link and returns the description as text. Nothing is stored.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const url = typeof body?.url === "string" ? body.url : "";
  if (!url || url.length > 2000) return NextResponse.json({ error: "Paste a job link." }, { status: 400 });

  try {
    const posting = await fetchJobPosting(url);
    return NextResponse.json(posting);
  } catch (e) {
    const message = e instanceof JobLinkError ? e.message : "We couldn't read that link. Paste the description instead.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
