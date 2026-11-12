import type { Metadata } from "next";
import { Onest, Unbounded } from "next/font/google";
import "./globals.css";

// Both families are drawn for Cyrillic. The "cyrillic-ext" subset carries the
// Kazakh letters (ә ғ қ ң ө ұ ү һ і), so Kazakh text never falls back to a
// different font mid-word.
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

// Wide geometric display face, used for page headings only.
const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "LMS",
  description: "Projects, submissions and feedback, plus a university major recommender.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // suppressHydrationWarning: browser extensions (e.g. Bitdefender, which adds
  // "bis_register" / "__processed_…" attributes) edit <html>/<body> before React
  // hydrates. It only ignores attribute differences on these two elements,
  // not real bugs in their children.
  return (
    <html lang="en" className={`${onest.variable} ${unbounded.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
