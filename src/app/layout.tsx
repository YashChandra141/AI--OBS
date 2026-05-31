import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI OBS Web Recorder",
  description:
    "Browser-first AI screen recorder with local safety and AI summaries.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
