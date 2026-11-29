import { describe, expect, it } from "vitest";
import { buildGeoAutoSchema, organizationJsonLd } from "./geoAutoSchema";

const identity = {
  name: "Canopy Test Co",
  description: "Family guidance directory",
  logoUrl: "/api/assets/logo-1/",
  email: "hello@example.com",
  phone: "+1 555 0100",
  address: {
    streetAddress: "1 Main St",
    addressLocality: "Austin",
    addressRegion: "TX",
    postalCode: "78701",
    addressCountry: "US",
  },
  socialProfiles: ["https://facebook.com/canopy", "https://instagram.com/canopy"],
  openingHours: [{ dayOfWeek: "Monday", opens: "09:00", closes: "17:00" }],
};

describe("organizationJsonLd", () => {
  it("maps global company settings into Organization schema", () => {
    const schema = organizationJsonLd(identity, "https://example.com") as Record<string, unknown>;

    expect(schema["@type"]).toBe("Organization");
    expect(schema["@id"]).toBe("https://example.com/#organization");
    expect(schema.name).toBe("Canopy Test Co");
    expect(schema.email).toBe("hello@example.com");
    expect(schema.telephone).toBe("+1 555 0100");
    expect(schema.logo).toEqual({
      "@type": "ImageObject",
      url: "https://example.com/api/assets/logo-1/",
    });
    expect(schema.sameAs).toEqual(identity.socialProfiles);
    expect(schema.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Monday",
        opens: "09:00",
        closes: "17:00",
      },
    ]);
  });

  it("falls back to global site settings when company name and logo are missing", () => {
    const schema = organizationJsonLd(
      {
        name: "  ",
        siteName: "Canopy Directory",
        siteUrl: "https://global.example",
        siteIconUrl: "/icon.png",
      },
      "https://example.com",
    ) as Record<string, unknown>;

    expect(schema["@id"]).toBe("https://global.example/#organization");
    expect(schema.url).toBe("https://global.example/");
    expect(schema.name).toBe("Canopy Directory");
    expect(schema.logo).toEqual({
      "@type": "ImageObject",
      url: "https://example.com/icon.png",
    });
  });

  it("returns null without a company or site name", () => {
    expect(organizationJsonLd({ name: "  " })).toBeNull();
  });
});

describe("buildGeoAutoSchema", () => {
  const graph = buildGeoAutoSchema({
    page: {
      url: "https://example.com/g/programs/San-Diego-California-CA/",
      name: "Programs in San Diego, CA",
      description: "Local programs in San Diego, CA.",
    },
    breadcrumbs: [
      { name: "Home", url: "https://example.com/" },
      { name: "Programs", url: "https://example.com/g/programs/" },
    ],
    itemLists: [
      {
        name: "Nearby cities",
        description: "Cities near San Diego, CA.",
        items: [{ name: "Dallas, TX", url: "https://example.com/g/programs/Dallas-TX/" }],
      },
    ],
    faqs: [{ q: "How much does it cost in San Diego, CA?", a: "It varies." }],
    organization: identity,
    customSchema: { "@type": "MedicalOrganization", name: "Canopy Test Co" },
    siteUrl: "https://example.com",
  }) as { "@context": string; "@graph": Array<Record<string, unknown>> };

  it("emits one graph with the page, site, organization, and content nodes", () => {
    expect(graph["@context"]).toBe("https://schema.org");
    const types = graph["@graph"].map((node) => node["@type"]);
    expect(types).toContain("WebPage");
    expect(types).toContain("WebSite");
    expect(types).toContain("Organization");
    expect(types).toContain("BreadcrumbList");
    expect(types).toContain("ItemList");
    expect(types).toContain("FAQPage");
    expect(types).toContain("MedicalOrganization");
  });

  it("makes each region page node unique", () => {
    const webPage = graph["@graph"].find((node) => node["@type"] === "WebPage")!;
    expect(webPage["@id"]).toBe(
      "https://example.com/g/programs/San-Diego-California-CA/#webpage",
    );
    expect(webPage.name).toBe("Programs in San Diego, CA");
    expect(webPage.isPartOf).toEqual({ "@id": "https://example.com/#website" });
    expect(webPage.about).toEqual({
      "@type": "Thing",
      name: "Programs in San Diego, CA",
    });
  });

  it("uses global site settings for the WebSite node", () => {
    const withGlobalSite = buildGeoAutoSchema({
      page: {
        url: "https://example.com/g/programs/",
        name: "Programs",
        description: "All programs.",
      },
      breadcrumbs: [],
      organization: {
        name: "  ",
        siteName: "Canopy Directory",
        siteUrl: "https://global.example",
      },
      siteUrl: "https://example.com",
    }) as { "@graph": Array<Record<string, unknown>> };
    const webSite = withGlobalSite["@graph"].find((node) => node["@type"] === "WebSite")!;

    expect(webSite["@id"]).toBe("https://global.example/#website");
    expect(webSite.url).toBe("https://global.example/");
    expect(webSite.name).toBe("Canopy Directory");
  });

  it("flattens custom @graph schemas instead of nesting a graph inside a graph", () => {
    const withGraph = buildGeoAutoSchema({
      page: {
        url: "https://example.com/g/programs/",
        name: "Programs",
        description: "All programs.",
      },
      breadcrumbs: [],
      customSchema: {
        "@context": "https://schema.org",
        "@graph": [{ "@type": "MedicalBusiness", name: "One" }],
      },
    }) as { "@graph": Array<Record<string, unknown>> };

    expect(withGraph["@graph"].some((node) => Array.isArray(node["@graph"]))).toBe(false);
    expect(withGraph["@graph"].map((node) => node["@type"])).toContain("MedicalBusiness");
  });

  it("omits empty optional nodes", () => {
    const minimal = buildGeoAutoSchema({
      page: {
        url: "https://example.com/g/programs/",
        name: "Programs",
        description: "All programs.",
      },
      breadcrumbs: [],
    }) as { "@graph": Array<Record<string, unknown>> };

    const types = minimal["@graph"].map((node) => node["@type"]);
    expect(types).not.toContain("Organization");
    expect(types).not.toContain("ItemList");
    expect(types).not.toContain("FAQPage");
  });
});
