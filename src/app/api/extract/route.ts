import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB is plenty for a resume or a job post.

// Turns an uploaded PDF into plain text. Nothing is stored: the file is read
// in memory and only the text goes back to the browser.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "That file is over 5 MB." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  // Check the real file signature, not just the name or the browser's MIME type.
  const isPdf = bytes.length > 4 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
  if (!isPdf) {
    return NextResponse.json({ error: "Please upload a PDF file." }, { status: 415 });
  }

  try {
    const pdf = await getDocumentProxy(bytes);
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    // Drop icon glyphs (contact-row symbols in resumes) that come out as junk characters.
    const clean = text.replace(/[\uFFFD\uE000-\uF8FF]/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (clean.length < 50) {
      return NextResponse.json(
        { error: "We couldn't read text from this PDF. It may be a scanned image. Paste the text instead." },
        { status: 422 },
      );
    }
    return NextResponse.json({ text: clean.slice(0, 15000), pages: totalPages });
  } catch {
    return NextResponse.json({ error: "We couldn't read that PDF. Try another file or paste the text." }, { status: 422 });
  }
}
