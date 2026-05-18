import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Breakdance AI",
  description: "Compact DSL to Breakdance JSON generator"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
