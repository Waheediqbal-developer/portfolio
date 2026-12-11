import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Waheed Iqbal · Applied AI Engineer",
  description: "I build AI systems that see, read and decide: LLM apps, agents and computer vision, each with an evaluation. Based in Islamabad, open to onsite or remote roles.",
  openGraph: {
    title: "Waheed Iqbal · Applied AI Engineer",
    description: "LLM apps, agents and computer vision, each shipped with an evaluation.",
    images: ["/img/og.jpg"],
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#070a12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
