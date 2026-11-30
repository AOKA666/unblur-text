import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { variants } from "@/content/variants";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = ["/", "/pricing", "/privacy", "/terms", ...variants.map((v) => `/${v.slug}`)];

  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
