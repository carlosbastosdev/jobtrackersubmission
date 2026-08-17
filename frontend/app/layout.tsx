import type { Metadata } from "next";
import "./globals.css";

// Note: this project originally used `next/font/google` (Geist), but the
// build/CI sandbox used for this assessment has no egress to
// fonts.googleapis.com. Falling back to the system font stack keeps the
// build hermetic; swap back to `next/font/google` (or `next/font/local`
// with vendored font files) in an environment with normal internet access.
export const metadata: Metadata = {
  title: "JobTracker",
  description: "Multi-tenant job management for roofing companies",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
