import { prisma, TENANT_ID, MemoryCache } from "@/modules/shared";
import type { GeoAutoOpeningHours, GeoAutoOrganization } from "./geoAutoSchema";

const CACHE_KEY = "public-company-identity";
const identityCache = new MemoryCache<GeoAutoOrganization | null>(60_000);

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

const SOCIAL_URL_BUILDERS: Record<string, (value: string) => string> = {
  facebook: (value) => `https://www.facebook.com/${value}`,
  twitter: (value) => `https://twitter.com/${value}`,
  instagram: (value) => `https://www.instagram.com/${value}`,
  linkedin: (value) => `https://www.linkedin.com/company/${value}`,
  youtube: (value) => `https://www.youtube.com/@${value}`,
  pinterest: (value) => `https://www.pinterest.com/${value}`,
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function socialProfileUrls(value: unknown): string[] {
  const social = asRecord(value);
  return Object.entries(SOCIAL_URL_BUILDERS)
    .map(([platform, build]) => {
      const raw = readString(social, platform);
      if (!raw) return null;
      if (/^https?:\/\//i.test(raw)) return raw;
      return build(raw.replace(/^@/, ""));
    })
    .filter((url): url is string => Boolean(url));
}

function openingHours(value: unknown): GeoAutoOpeningHours[] {
  const hours = asRecord(value);
  return DAYS.flatMap((day) => {
    const entry = asRecord(hours[day]);
    const opens = readString(entry, "opens");
    const closes = readString(entry, "closes");
    if (!opens || !closes) return [];
    return [{ dayOfWeek: day.charAt(0).toUpperCase() + day.slice(1), opens, closes }];
  });
}

async function safeDb<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch {
    return fallback;
  }
}
async function fetchPublicCompanyIdentity(): Promise<GeoAutoOrganization | null> {
  const tenant = await safeDb(
    () =>
      prisma.tenant.findUnique({
        where: { id: TENANT_ID },
        select: { companyId: true, theme: true },
      }),
    null,
  );
  const company = tenant?.companyId
    ? await safeDb(
        () => prisma.company.findUnique({ where: { id: tenant.companyId! } }),
        null,
      )
    : await safeDb(
        () => prisma.company.findUnique({ where: { tenantId: TENANT_ID } }),
        null,
      );
  const general = asRecord(asRecord(tenant?.theme).generalSettings);
  const siteName = readString(general, "siteTitle");
  const siteUrl = readString(general, "siteUrl");
  const siteIconUrl = readString(general, "siteIconUrl");
  const name = company?.name?.trim() || siteName;
  if (!name) return null;

  const contact = asRecord(company?.contactInfo);
  const social = asRecord(company?.socialMedia);

  return {
    name,
    siteName,
    siteUrl,
    siteIconUrl,
    description: company?.description || company?.tagline || readString(general, "tagline"),
    logoUrl: company?.logoAssetId ? `/api/assets/${company.logoAssetId}/` : null,
    email: readString(contact, "email"),
    phone: readString(contact, "phone"),
    address: {
      streetAddress: readString(contact, "address"),
      addressLocality: readString(contact, "city"),
      addressRegion: readString(contact, "state"),
      postalCode: readString(contact, "zip"),
      addressCountry: readString(contact, "country"),
    },
    socialProfiles: socialProfileUrls(social),
    openingHours: openingHours(company?.businessHours),
  };
}

export async function loadPublicCompanyIdentity(): Promise<GeoAutoOrganization | null> {
  const cached = identityCache.get(CACHE_KEY);
  if (cached !== undefined) return cached;
  const identity = await fetchPublicCompanyIdentity();
  identityCache.set(CACHE_KEY, identity);
  return identity;
}

export function clearPublicCompanyIdentityCache(): void {
  identityCache.delete(CACHE_KEY);
}
