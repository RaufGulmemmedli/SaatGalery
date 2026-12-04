import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  const base = siteConfig.url.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /s/ qəsdən bağlanmır: satıcı linki sosial şəbəkədə önizləmə göstərməlidir.
        disallow: [
          "/admin",
          "/seller",
          "/account",
          "/login",
          "/register",
          "/checkout",
          "/cart",
          "/wishlist",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
