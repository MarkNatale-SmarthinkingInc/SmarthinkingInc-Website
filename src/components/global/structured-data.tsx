import { type LinkField, asText, isFilled } from "@prismicio/client";

import { createClient } from "@/prismicio";
import { getMetadataBase } from "@/utils/seo";

/**
 * Site-wide schema.org JSON-LD, rendered once in the root layout.
 *
 * - WebSite: tells Google which site name to show above results, since page
 *   titles deliberately leave the brand out.
 * - ProfessionalService (an Organization/LocalBusiness subtype): who the
 *   business is and where it is, for knowledge panels and AI answers.
 *
 * Contact details come from the Prismic footer and social links from Settings,
 * so this stays in step with what the site shows. Anything missing or
 * unparseable is left out rather than guessed.
 */

const NAME = "Smarthinking Inc.";

// "828 Ralph McGill Boulevard, Suite W1, Atlanta GA. 30306"
//   → street "828 Ralph McGill Boulevard, Suite W1", city, state, zip.
const ADDRESS_PATTERN =
  /^(.+),\s*([^,]+?),?\s+([A-Z]{2})\.?,?\s+(\d{5}(?:-\d{4})?)$/;

function parseAddress(text: string) {
  const match = text.trim().match(ADDRESS_PATTERN);
  if (!match) return undefined;
  const [, street, city, state, zip] = match;
  return {
    "@type": "PostalAddress",
    streetAddress: street,
    addressLocality: city,
    addressRegion: state,
    postalCode: zip,
    addressCountry: "US",
  };
}

// Only real profile URLs: Settings currently holds bare placeholders like
// https://instagram.com, which would tell Google nothing about this business.
function profileUrl(link: LinkField): string | undefined {
  if (!isFilled.link(link) || !("url" in link) || !link.url) return undefined;
  try {
    const url = new URL(link.url);
    return url.pathname.replace(/\/+$/, "") ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export default async function StructuredData() {
  const client = createClient();
  const [settings, footer] = await Promise.all([
    client.getSingle("settings"),
    client.getSingle("footer"),
  ]);

  const origin = getMetadataBase().origin;
  const phoneDigits = footer.data.contact_phone?.replace(/\D/g, "") ?? "";
  const sameAs = [
    profileUrl(settings.data.instagram_link),
    profileUrl(settings.data.linkedin_link),
  ].filter(Boolean);

  const graph = [
    {
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: NAME,
      alternateName: "Smarthinking",
      url: `${origin}/`,
      publisher: { "@id": `${origin}/#organization` },
    },
    {
      "@type": "ProfessionalService",
      "@id": `${origin}/#organization`,
      name: NAME,
      alternateName: "Smarthinking",
      url: `${origin}/`,
      logo: `${origin}/favicon.png`,
      image: `${origin}/og-image.jpg`,
      description: settings.data.meta_description || undefined,
      email: footer.data.contact_email?.toLowerCase() || undefined,
      telephone:
        phoneDigits.length === 10
          ? `+1-${phoneDigits.slice(0, 3)}-${phoneDigits.slice(3, 6)}-${phoneDigits.slice(6)}`
          : undefined,
      address: parseAddress(asText(footer.data.contact_address)),
      areaServed: "Worldwide",
      sameAs: sameAs.length ? sameAs : undefined,
    },
  ];

  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD must be inline; values are serialized, "<" escaped below
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": graph,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
