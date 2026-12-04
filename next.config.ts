import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      // Yalnız lokal işləmə üçün
      ...(process.env.NODE_ENV === "production"
        ? []
        : [{ protocol: "http" as const, hostname: "localhost" }]),
    ],
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "motion"],
    // İki vəsiqə şəkli (klientdə kiçildilir). Vercel limiti 4.5 MB-dır.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
