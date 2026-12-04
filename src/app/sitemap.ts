import type { MetadataRoute } from "next";
import { getAllPublicSlugs } from "@/lib/queries";
import { siteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");

  const staticRoutes = [
    "",
    "/shop",
    "/collections",
    "/brands",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: (path === "" || path === "/shop" ? "daily" : "monthly") as
      | "daily"
      | "monthly",
    priority: path === "" ? 1 : path === "/shop" ? 0.9 : 0.5,
  }));

  const { products, collections, brands } = await getAllPublicSlugs();

  const dynamicRoutes = (prefix: string, rows: { slug: string; updatedAt: Date }[], priority: number) =>
    rows.map((row) => ({
      url: `${base}/${prefix}/${row.slug}`,
      lastModified: row.updatedAt,
      changeFrequency: "weekly" as const,
      priority,
    }));

  return [
    ...staticRoutes,
    ...dynamicRoutes("product", products, 0.8),
    ...dynamicRoutes("collections", collections, 0.7),
    ...dynamicRoutes("brands", brands, 0.7),
  ];
}
