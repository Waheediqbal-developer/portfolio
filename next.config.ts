import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  // The project demos live on this site; their existing back-ends answer behind these paths.
  async rewrites() {
    return [
      { source: "/api/paperlens/:path*", destination: "https://paperlens-delta.vercel.app/api/:path*" },
      { source: "/api/payroll/:path*", destination: "https://payroll-agent-phi.vercel.app/api/:path*" },
    ];
  },
};

export default nextConfig;
