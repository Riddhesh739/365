import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "365",
  description: "One minute a day. No edits. No filters. Just you.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
