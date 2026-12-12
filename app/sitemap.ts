import type { MetadataRoute } from "next";

const SITE = "https://waheed-iqbal.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/work/dental-xray", "/work/paperlens", "/work/payroll-agent", "/work/people-analytics"].map((p) => ({
    url: `${SITE}${p}`, changeFrequency: "monthly", priority: p ? 0.8 : 1,
  }));
}
