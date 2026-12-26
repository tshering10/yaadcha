import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YaadCha",
  description: "A document renewal reminder app for Nepal.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
