import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// Robot yoxlaması (Turnstile) açılıbsa onun skripti və iframe-i icazəli olur
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ? "https://challenges.cloudflare.com"
  : "";

/**
 * Şəkil optimizatoru yalnız öz saxlancımızı qəbul edir. `hostname: "**"` olsaydı,
 * istənilən kəs bizim kvota hesabına istənilən saytın şəklini emal etdirərdi.
 */
function remoteImageHosts() {
  const patterns: { protocol: "https"; hostname: string; pathname: string }[] = [];
  const sources = [
    { url: process.env.NEXT_PUBLIC_SUPABASE_URL, pathname: "/storage/v1/object/public/**" },
    { url: process.env.NEXT_PUBLIC_LOGO_URL, pathname: "/**" },
  ];
  for (const { url, pathname } of sources) {
    if (url?.startsWith("https://")) {
      patterns.push({ protocol: "https", hostname: new URL(url).hostname, pathname });
    }
  }
  return patterns;
}

/**
 * Next öz daxili skriptlərini səhifəyə yazır, ona görə `script-src`-də
 * 'unsafe-inline' qalır; kənar domendən skript, iframe və plugin isə bağlıdır.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"} ${turnstile}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isProd ? "" : " ws:"}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  `frame-src ${turnstile || "'none'"}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: remoteImageHosts(),
    localPatterns: [{ pathname: "/uploads/**" }, { pathname: "/brand/**" }],
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "motion"],
    // İki vəsiqə şəkli (klientdə kiçildilir). Vercel limiti 4.5 MB-dır.
    serverActions: { bodySizeLimit: "4mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/documents/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      // Şifrə bərpa linki: başqa sayta ötürülməsin, axtarışa düşməsin
      {
        source: "/reset-password/:token",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      // Gizli status linki başqa sayta ötürülməsin və axtarışa düşməsin
      {
        source: "/status/:token",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
