import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import type { TailoredResume } from "./resume";

// Plain, ATS-friendly PDFs: one column, real text (no images), standard fonts.

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 46;
const INK = rgb(0.1, 0.1, 0.12);
const SOFT = rgb(0.35, 0.35, 0.4);
const ACCENT = rgb(0.72, 0.42, 0.2);

/** Standard PDF fonts only cover Windows-1252. Map common characters, drop the rest. */
export function toWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u25CF\u25AA]/g, "-")
    .replace(/\u20B9/g, "Rs ")
    .replace(/[\u00A0\u2007\u202F]/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

class Writer {
  private page: PDFPage;
  private y: number;
  constructor(private doc: PDFDocument, private font: PDFFont, private bold: PDFFont) {
    this.page = doc.addPage([A4.width, A4.height]);
    this.y = A4.height - MARGIN;
  }

  private ensure(height: number) {
    if (this.y - height < MARGIN) {
      this.page = this.doc.addPage([A4.width, A4.height]);
      this.y = A4.height - MARGIN;
    }
  }

  private wrap(text: string, size: number, width: number, font: PDFFont): string[] {
    const lines: string[] = [];
    for (const para of toWinAnsi(text).split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > width && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
    }
    return lines;
  }

  text(text: string, { size = 10, bold = false, color = INK, indent = 0, gap = 4 } = {}) {
    const font = bold ? this.bold : this.font;
    const lineHeight = size * 1.35;
    for (const l of this.wrap(text, size, A4.width - 2 * MARGIN - indent, font)) {
      this.ensure(lineHeight);
      this.page.drawText(l, { x: MARGIN + indent, y: this.y - size, size, font, color });
      this.y -= lineHeight;
    }
    this.y -= gap;
  }

  bullet(text: string) {
    const size = 9.8;
    this.ensure(size * 1.35);
    this.page.drawText("\u2022", { x: MARGIN + 3, y: this.y - size, size, font: this.font, color: SOFT });
    this.text(text, { size, indent: 13, gap: 2 });
  }

  /** Bold text on the left and muted text right-aligned on the same line (role / dates). */
  row(left: string, right: string, { size = 10.5, leftColor = INK } = {}) {
    const lineHeight = size * 1.4;
    this.ensure(lineHeight);
    const r = toWinAnsi(right);
    const rWidth = r ? this.font.widthOfTextAtSize(r, size - 1) : 0;
    const maxLeft = A4.width - 2 * MARGIN - rWidth - 12;
    let l = toWinAnsi(left);
    while (l.length > 3 && this.bold.widthOfTextAtSize(l, size) > maxLeft) l = l.slice(0, -2);
    this.page.drawText(l, { x: MARGIN, y: this.y - size, size, font: this.bold, color: leftColor });
    if (r) this.page.drawText(r, { x: A4.width - MARGIN - rWidth, y: this.y - size, size: size - 1, font: this.font, color: SOFT });
    this.y -= lineHeight;
  }

  /** "Label: value" with a bold label, wrapping the value under itself. */
  labeled(label: string, value: string, { size = 9.8, gap = 2.5 } = {}) {
    const lab = `${toWinAnsi(label)}: `;
    const labWidth = this.bold.widthOfTextAtSize(lab, size);
    const lines = this.wrap(value, size, A4.width - 2 * MARGIN - labWidth, this.font);
    const lineHeight = size * 1.38;
    lines.forEach((l, i) => {
      this.ensure(lineHeight);
      if (i === 0) this.page.drawText(lab, { x: MARGIN, y: this.y - size, size, font: this.bold, color: INK });
      this.page.drawText(l, { x: MARGIN + labWidth, y: this.y - size, size, font: this.font, color: INK });
      this.y -= lineHeight;
    });
    this.y -= gap;
  }

  heading(text: string) {
    this.y -= 7;
    this.ensure(32);
    this.page.drawText(toWinAnsi(text.toUpperCase()), { x: MARGIN, y: this.y - 10.5, size: 10.5, font: this.bold, color: ACCENT });
    this.y -= 15;
    this.page.drawLine({ start: { x: MARGIN, y: this.y }, end: { x: A4.width - MARGIN, y: this.y }, thickness: 0.6, color: rgb(0.8, 0.8, 0.82) });
    this.y -= 7;
  }

  space(h: number) {
    this.y -= h;
  }
}

async function open() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  return { doc, w: new Writer(doc, font, bold) };
}

export async function resumePdf(r: TailoredResume): Promise<Uint8Array> {
  const { doc, w } = await open();
  doc.setTitle(`${r.name || "Resume"} - Resume`);
  if (r.name) w.text(r.name, { size: 22, bold: true, gap: 3 });
  if (r.contact.length) w.text(r.contact.join("   |   "), { size: 9, color: SOFT, gap: 4 });

  if (r.summary) {
    w.heading("Summary");
    w.text(r.summary, { size: 9.8, gap: 2 });
  }
  if (r.experience.length) {
    w.heading("Experience");
    r.experience.forEach((e, i) => {
      w.row(`${e.role}  \u00b7  ${e.org}`, e.dates);
      e.bullets.forEach((b) => w.bullet(b.text));
      if (i < r.experience.length - 1) w.space(5);
    });
  }
  if (r.projects.length) {
    w.heading("Projects");
    r.projects.forEach((p, i) => {
      w.row(p.name, "");
      if (p.tech) w.text(p.tech, { size: 8.8, color: SOFT, gap: 2.5 });
      p.bullets.forEach((b) => w.bullet(b.text));
      if (i < r.projects.length - 1) w.space(5);
    });
  }
  if (r.skills.length) {
    w.heading("Technical skills");
    for (const g of r.skills) w.labeled(g.group, g.items.join(", "));
  }
  if (r.education.length) {
    w.heading("Education");
    for (const e of r.education) {
      w.row(e.institution, e.dates);
      const line = [e.degree, e.score].filter(Boolean).join("  \u00b7  ");
      if (line) w.text(line, { size: 9.8, gap: 2 });
      if (e.details) w.text(e.details, { size: 8.8, color: SOFT, gap: 3 });
    }
  }
  if (r.leadership.length) {
    w.heading("Leadership");
    r.leadership.forEach((l, i) => {
      w.row(l.heading, l.dates);
      l.bullets.forEach((b) => w.bullet(b));
      if (i < r.leadership.length - 1) w.space(5);
    });
  }
  if (r.achievements.length) {
    w.heading("Achievements");
    r.achievements.forEach((a) => w.bullet(a));
  }
  return doc.save();
}

export async function coverLetterPdf(letter: string, header?: { name: string; contact: string[] }): Promise<Uint8Array> {
  const { doc, w } = await open();
  doc.setTitle(`${header?.name || "Cover letter"} - Cover letter`);
  if (header?.name) w.text(header.name, { size: 18, bold: true, gap: 2 });
  if (header?.contact.length) w.text(header.contact.join("  |  "), { size: 9, color: SOFT, gap: 18 });
  w.text(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), { color: SOFT, gap: 14 });
  for (const para of letter.split(/\n\s*\n/)) w.text(para.trim(), { size: 10.5, gap: 10 });
  return doc.save();
}

/** "Riya Sharma", "Coinbook" -> "Riya_Sharma_Coinbook_Resume.pdf" */
export function pdfFileName(parts: string[], kind: "Resume" | "Cover_Letter") {
  const clean = parts.filter(Boolean).map((p) => p.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  return `${[...clean, kind].join("_")}.pdf`;
}
