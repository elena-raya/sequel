import type { Metadata } from "next";
import "./globals.css";

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Sequel",
  openGraph: {
    title: "Sequel",
    description: "The next step, with its reason. Built from public information, invented data, not affiliated with Ramp.",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Sequel" },
  description:
    "The next step, with its reason. Built from public information, invented data, not affiliated with Ramp.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
