import type { MetadataRoute } from "next";

import { filter } from "@prismicio/client";

import { createClient } from "@/prismicio";
import { getMetadataBase } from "@/utils/seo";

/**
 * /sitemap.xml, built from Prismic on request.
 *
 * Every Prismic fetch is tagged "prismic" (src/prismicio.ts), so the publish
 * webhook that revalidates pages (/api/revalidate) refreshes this too: a new
 * blog post, work item or service appears here once published, no rebuild.
 *
 * Pages that are not Prismic-routed (the new Services subpages, films, the
 * email diagnostic) are listed by hand below — add new code-only pages there.
 * /services-old and /slice-simulator are left out on purpose.
 */

// Prismic types with a page of their own. Everything else (settings,
// navigation, footer, podcast, testimonials, service_subpage) is content
// shown inside other pages and has no URL to list.
const ROUTED_TYPES = [
  "homepage",
  "about",
  "services",
  "service",
  "works",
  "work",
  "blog",
  "blog_post",
  "contact",
  "privacy_policy",
  "terms_of_service",
];

const CODE_ONLY_PATHS = [
  "/services/brand-foundation",
  "/services/brand-activation",
  "/services/marketing-orchestration",
  "/services/email-diagnostic",
  "/films",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getMetadataBase();
  const client = createClient();

  const docs = await client.dangerouslyGetAll({
    filters: [filter.any("document.type", ROUTED_TYPES)],
  });

  const prismicEntries: MetadataRoute.Sitemap = docs.flatMap((doc) =>
    doc.url
      ? [
          {
            url: new URL(doc.url, base).toString(),
            lastModified: new Date(doc.last_publication_date),
          },
        ]
      : [],
  );

  const codeEntries: MetadataRoute.Sitemap = CODE_ONLY_PATHS.map((path) => ({
    url: new URL(path, base).toString(),
  }));

  return [...prismicEntries, ...codeEntries];
}
