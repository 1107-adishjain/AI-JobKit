import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "JobKit: from job post to send-ready outreach in 60 seconds",
  description:
    "Paste a job description and your resume. Get a cold email, LinkedIn note, follow-ups and tailored resume bullets, using only what's really on your resume.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>{children}</body>
    </html>
  );
}
