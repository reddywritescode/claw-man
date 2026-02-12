import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Claw-Man — Mission Control for OpenClaw Agents",
  description: "Manage, monitor, and dispatch tasks to your OpenClaw AI agents from one beautiful dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
