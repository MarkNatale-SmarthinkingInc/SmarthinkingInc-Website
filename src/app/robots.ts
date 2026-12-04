import type { MetadataRoute } from "next";

import { getMetadataBase } from "@/utils/seo";

/**
 * /robots.txt. Production allows everything except API routes, Prismic
 * plumbing and the preserved old Services page; every other deployment
 * (staging, Vercel previews) blocks crawlers outright so test builds never
 * compete with the live site in search results.
 */
export default function robots(): MetadataRoute.Robots {
  const base = getMetadataBase();

  if (process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/slice-simulator", "/services-old"],
    },
    sitemap: new URL("/sitemap.xml", base).toString(),
    host: base.origin,
  };
}
