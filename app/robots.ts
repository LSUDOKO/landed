import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://landed.adoranto737.workers.dev";

export default function robots(): MetadataRoute.Robots {
  // Claim, pay and receipt pages are personal: keep them out of search results.
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/c", "/pay", "/r/", "/api/"] }], sitemap: `${SITE}/sitemap.xml` };
}
