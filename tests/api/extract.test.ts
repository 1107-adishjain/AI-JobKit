import { PDFDocument, StandardFonts } from "pdf-lib";
import { POST } from "@/app/api/extract/route";

async function makePdf(text: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage();
  text.split("\n").forEach((line, i) => page.drawText(line, { x: 50, y: 750 - i * 16, size: 11, font }));
  return doc.save();
}

function upload(bytes: Uint8Array, name = "resume.pdf", type = "application/pdf") {
  const form = new FormData();
  form.append("file", new File([bytes as BlobPart], name, { type }));
  return new Request("http://localhost/api/extract", { method: "POST", body: form });
}

describe("POST /api/extract", () => {
  test("returns the text of a real PDF", async () => {
    const pdf = await makePdf("Riya Sharma\nBackend Intern at PayLane\nBuilt payment integrations in Node.js with idempotent retries");
    const res = await POST(upload(pdf));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.text).toContain("Backend Intern at PayLane");
    expect(body.pages).toBe(1);
  });

  test("rejects a file that is not really a PDF, whatever its name", async () => {
    const res = await POST(upload(new TextEncoder().encode("hello, not a pdf"), "fake.pdf"));
    expect(res.status).toBe(415);
  });

  test("rejects files over 5 MB", async () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    big.set(new TextEncoder().encode("%PDF-"));
    const res = await POST(upload(big));
    expect(res.status).toBe(413);
  });

  test("asks for pasted text when a PDF has almost no text (scanned image)", async () => {
    const res = await POST(upload(await makePdf("Hi")));
    expect(res.status).toBe(422);
  });

  test("rejects a request with no file", async () => {
    const res = await POST(new Request("http://localhost/api/extract", { method: "POST", body: new FormData() }));
    expect(res.status).toBe(400);
  });
});
