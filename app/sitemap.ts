import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://landed.adoranto737.workers.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/send", "/request", "/history"].map((p) => ({ url: `${SITE}${p}`, changeFrequency: "weekly", priority: p === "/" ? 1 : 0.6 }));
}
