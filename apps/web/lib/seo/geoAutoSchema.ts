import { SITE_URL } from "./geoCategorySeo";

export type GeoAutoAddress = {
  streetAddress?: string | null;
  addressLocality?: string | null;
  addressRegion?: string | null;
  postalCode?: string | null;
  addressCountry?: string | null;
};

export type GeoAutoOpeningHours = {
  dayOfWeek: string;
  opens: string;
  closes: string;
};

export type GeoAutoOrganization = {
  name: string;
  siteName?: string | null;
  siteUrl?: string | null;
  siteIconUrl?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: GeoAutoAddress | null;
  socialProfiles?: string[];
  openingHours?: GeoAutoOpeningHours[];
};

type GeoAutoPage = {
  url: string;
  name: string;
  description: string;
};

type GeoAutoItemList = {
  name: string;
  description: string;
  items: Array<{ name: string; url: string }>;
};

function absoluteUrl(url: string, siteUrl: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("//")) return `https:${url}`;
  return `${siteUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

function cleanStrings(values: Array<string | null | undefined> | undefined): string[] {
  return (values ?? [])
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim());
}

export function organizationJsonLd(
  identity: GeoAutoOrganization | null | undefined,
  siteUrl = SITE_URL,
): Record<string, unknown> | null {
  const resolvedName = identity?.name?.trim() || identity?.siteName?.trim();
  if (!identity || !resolvedName) return null;
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const organizationUrl = identity.siteUrl?.trim()
    ? absoluteUrl(identity.siteUrl.trim(), baseUrl).replace(/\/+$/, "")
    : baseUrl;
  const resolvedLogoUrl = identity.logoUrl?.trim() || identity.siteIconUrl?.trim();
  const address = identity.address;
  const postalAddress = address
    ? {
        "@type": "PostalAddress",
        ...Object.fromEntries(
          Object.entries(address).filter(
            ([, value]) => typeof value === "string" && value.trim().length > 0,
          ),
        ),
      }
    : null;
  const openingHoursSpecification = (identity.openingHours ?? [])
    .filter((hours) => hours.dayOfWeek?.trim() && hours.opens?.trim() && hours.closes?.trim())
    .map((hours) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: hours.dayOfWeek,
      opens: hours.opens,
      closes: hours.closes,
    }));

  return {
    "@type": "Organization",
    "@id": `${organizationUrl}/#organization`,
    url: `${organizationUrl}/`,
    name: resolvedName,
    ...(identity.description?.trim() ? { description: identity.description.trim() } : {}),
    ...(resolvedLogoUrl
      ? {
          logo: {
            "@type": "ImageObject",
            url: absoluteUrl(resolvedLogoUrl, baseUrl),
          },
        }
      : {}),
    ...(identity.email?.trim() ? { email: identity.email.trim() } : {}),
    ...(identity.phone?.trim() ? { telephone: identity.phone.trim() } : {}),
    ...(postalAddress && Object.keys(postalAddress).length > 1 ? { address: postalAddress } : {}),
    ...(cleanStrings(identity.socialProfiles).length
      ? { sameAs: cleanStrings(identity.socialProfiles) }
      : {}),
    ...(openingHoursSpecification.length ? { openingHoursSpecification } : {}),
  };
}

function appendCustomSchema(graph: unknown[], customSchema: unknown): void {
  if (!customSchema || typeof customSchema !== "object") return;
  const record = customSchema as Record<string, unknown>;
  if (Array.isArray(record["@graph"])) {
    graph.push(...record["@graph"]);
    return;
  }
  graph.push(customSchema);
}

export function buildGeoAutoSchema({
  page,
  breadcrumbs,
  itemLists = [],
  faqs = [],
  organization = null,
  customSchema = null,
  siteUrl = SITE_URL,
}: {
  page: GeoAutoPage;
  breadcrumbs: Array<{ name: string; url: string }>;
  itemLists?: GeoAutoItemList[];
  faqs?: Array<{ q: string; a: string }>;
  organization?: GeoAutoOrganization | null;
  customSchema?: unknown;
  siteUrl?: string;
}): { "@context": string; "@graph": unknown[] } {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const identityUrl = organization?.siteUrl?.trim()
    ? absoluteUrl(organization.siteUrl.trim(), baseUrl).replace(/\/+$/, "")
    : baseUrl;
  const websiteId = `${identityUrl}/#website`;
  const organizationNode = organizationJsonLd(organization, baseUrl);
  const organizationId = organizationNode?.["@id"];

  const webSite = {
    "@type": "WebSite",
    "@id": websiteId,
    url: `${identityUrl}/`,
    name: organization?.name?.trim() || organization?.siteName?.trim() || page.name,
    ...(organizationId ? { publisher: { "@id": organizationId } } : {}),
  };
  const webPage = {
    "@type": "WebPage",
    "@id": `${page.url}#webpage`,
    url: page.url,
    name: page.name,
    description: page.description,
    isPartOf: { "@id": websiteId },
    about: { "@type": "Thing", name: page.name },
    ...(organizationId ? { publisher: { "@id": organizationId } } : {}),
  };
  const breadcrumbList = breadcrumbs.length
    ? {
        "@type": "BreadcrumbList",
        "@id": `${page.url}#breadcrumb`,
        itemListElement: breadcrumbs.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: item.url,
        })),
      }
    : null;

  const graph: unknown[] = [webSite];
  if (organizationNode) graph.push(organizationNode);
  graph.push(webPage);
  if (breadcrumbList) graph.push(breadcrumbList);

  itemLists.forEach((list, index) => {
    graph.push({
      "@type": "ItemList",
      "@id": `${page.url}#itemlist-${index + 1}`,
      name: list.name,
      description: list.description,
      itemListElement: list.items.map((item, itemIndex) => ({
        "@type": "ListItem",
        position: itemIndex + 1,
        name: item.name,
        url: item.url,
      })),
    });
  });

  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${page.url}#faq`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
  }

  appendCustomSchema(graph, customSchema);
  return { "@context": "https://schema.org", "@graph": graph };
}
