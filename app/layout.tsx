import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/next";
import Tracker from "@/components/Tracker";
import { profile } from "@/data/content";
import "./globals.css";

const SITE = "https://waheed-iqbal.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Waheed Iqbal · Applied AI Engineer",
  alternates: { canonical: "/" },
  description: "I build AI systems that see, read and decide: LLM apps, agents and computer vision, each with an evaluation. Based in Islamabad, open to onsite or remote roles.",
  openGraph: {
    title: "Waheed Iqbal · Applied AI Engineer",
    description: "LLM apps, agents and computer vision, each shipped with an evaluation.",
    images: ["/img/og.jpg"],
    type: "website",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person", "@id": `${SITE}/#person`, name: profile.name, jobTitle: profile.role, url: SITE, email: `mailto:${profile.email}`,
      image: `${SITE}/img/waheed-v2.webp`, address: { "@type": "PostalAddress", addressLocality: "Islamabad", addressCountry: "PK" },
      worksFor: [{ "@type": "Organization", name: "Turing" }, { "@type": "CollegeOrUniversity", name: "GIK Institute" }],
      alumniOf: { "@type": "CollegeOrUniversity", name: "Virtual University of Pakistan" },
      sameAs: [profile.linkedin, profile.github, profile.huggingface],
      knowsAbout: ["Large language models", "Retrieval-augmented generation", "AI agents", "Computer vision", "Model evaluation"],
    },
    { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: "Waheed Iqbal · Applied AI Engineer", author: { "@id": `${SITE}/#person` } },
    ...[["Tooth segmentation on X-rays", "/work/dental-xray"], ["PaperLens", "/work/paperlens"], ["Payroll agent", "/work/payroll-agent"], ["CCTV people analytics", "/work/people-analytics"]].map(([name, path]) => ({
      "@type": "SoftwareApplication", name, url: `${SITE}${path}`, applicationCategory: "DeveloperApplication", operatingSystem: "Web", author: { "@id": `${SITE}/#person` },
    })),
  ],
};

export const viewport: Viewport = { themeColor: "#070a12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <Tracker />
        <Analytics />
      </body>
    </html>
  );
}
