import { describe, expect, it } from "vitest";
import { buildGeoInternalLinks, injectInternalLinks } from "./internalLinks";

describe("injectInternalLinks", () => {
  it("wraps only the first safe occurrence of each phrase", () => {
    const html = injectInternalLinks(
      "<p>Texas programs help families. Texas programs are different.</p>",
      [{ phrase: "Texas programs", url: "/g/programs/Texas-TX/" }],
    );

    expect(html).toBe(
      '<p><a href="/g/programs/Texas-TX/">Texas programs</a> help families. Texas programs are different.</p>',
    );
  });

  it("does not link phrases inside existing anchors or tag attributes", () => {
    const html = injectInternalLinks(
      '<p class="Texas programs">Already linked <a href="/Texas programs">Texas programs</a> and Texas programs.</p>',
      [{ phrase: "Texas programs", url: "/g/programs/Texas-TX/" }],
    );

    expect(html).toContain('class="Texas programs"');
    expect(html).toContain('<a href="/Texas programs">Texas programs</a>');
    expect(html).toContain("and <a href=\"/g/programs/Texas-TX/\">Texas programs</a>.");
    expect(html.match(/href="\/g\/programs\/Texas-TX\/"/g)).toHaveLength(1);
  });

  it("respects maxLinks and skips non-internal URLs", () => {
    const html = injectInternalLinks(
      "<p>Texas Austin Dallas Houston</p>",
      [
        { phrase: "Texas", url: "/g/programs/Texas-TX/" },
        { phrase: "Austin", url: "/g/programs/Austin-TX/" },
        { phrase: "Dallas", url: "https://external.example.com" },
        { phrase: "Houston", url: "/g/programs/Houston-TX/" },
      ],
      { maxLinks: 2 },
    );

    expect(html).toContain('<a href="/g/programs/Texas-TX/">Texas</a>');
    expect(html).toContain('<a href="/g/programs/Austin-TX/">Austin</a>');
    expect(html).not.toContain("external.example.com");
    expect(html).not.toContain(">Houston</a>");
  });

  it("escapes quote characters in generated href attributes", () => {
    const html = injectInternalLinks('<p>Canopy "Programs"</p>', [
      { phrase: "Canopy", url: '/g/programs/?q=" Texas' },
    ]);

    expect(html).toContain('href="/g/programs/?q=&quot; Texas"');
  });
});

describe("buildGeoInternalLinks", () => {
  const links = buildGeoInternalLinks({
    categoryTitle: "Wilderness Therapy",
    categorySlug: "wilderness-therapy",
    regionName: "San Diego, CA",
    regionSlug: "San-Diego-California-CA",
    stateName: "California",
    stateRegionSlug: "California-CA",
    siblingRegions: [
      { name: "Los Angeles, CA", slug: "Los-Angeles-California-CA" },
      { name: "San Diego, CA", slug: "San-Diego-California-CA" },
    ],
    listings: [
      { title: "San Diego Program", slug: "san-diego-program" },
      { title: "San Diego Program", slug: "san-diego-program" },
    ],
  });

  it("builds relative internal links for the current category tree", () => {
    expect(links).toEqual(
      expect.arrayContaining([
        { phrase: "California", url: "/g/wilderness-therapy/California-CA/" },
        { phrase: "Los Angeles, CA", url: "/g/wilderness-therapy/Los-Angeles-California-CA/" },
        { phrase: "San Diego Program", url: "/listing/san-diego-program/" },
      ]),
    );
  });

  it("excludes self links and duplicates", () => {
    const phrases = links.map((link) => link.phrase);
    expect(phrases).not.toContain("San Diego, CA");
    expect(phrases.filter((phrase) => phrase === "San Diego Program")).toHaveLength(1);
  });

  it("does not point the current region name at the parent category", () => {
    const parentOnly = buildGeoInternalLinks({
      categoryTitle: "San Diego, CA",
      categorySlug: "wilderness-therapy",
      regionName: "San Diego, CA",
      regionSlug: "San-Diego-California-CA",
    });

    expect(parentOnly).toEqual([]);
  });
});
