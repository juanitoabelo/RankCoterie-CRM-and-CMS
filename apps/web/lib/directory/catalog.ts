/**
 * Rank Coterie — directory catalog data-access seam.
 *
 * Pages depend on the `CatalogRepo` interface, NOT on Prisma directly. This lets the
 * `/g/` SEO pages compile and render with mock data during Phase 1, and later swap in a
 * Prisma-backed repo (plus the visibility gate from `./visibility`) with zero page changes.
 *
 * SEO tokens live in `stateInit`/`cityInit`/`custom1`/`custom2` strings exactly as authored
 * in the legacy GeoCategory admin (canopy-architecture.md §6.5).
 */

import type { ExclusionRule, ListingTier, ListingStatus } from "./visibility";
import { getMockExclusions } from "./mockExclusions";

export interface CatalogCategory {
  id: string;
  slug: string; // legacy DomainKey, e.g. "wilderness-therapy"
  title: string;
  parentSlug: string | null; // top-level categories have null
  description: string; // category-level blob, tokens allowed
  stateInit: string | null; // state intro, tokens allowed
  stateDesc: string | null;
  cityInit: string | null;
  cityDesc: string | null;
  faq: Array<{ q: string; a: string }>; // canonical GeoCategory FAQ; row FAQs can override
  // SEO — parity with the Page content type (SeoFields: SEO / Advanced / Schema tabs).
  // seoTitle/metaDesc may contain {{region}} tokens; /g/* pages render them per region.
  seoTitle: string | null;
  metaDesc: string | null;
  metaKeywords: string[]; // parsed from the stored JSON array
  focusKeyphrase: string | null;
  ogImage: string | null;
  canonicalUrl: string | null; // parent /g/{slug}/ page only; region pages self-canonicalize
  robotsIndex: boolean;
  robotsFollow: boolean;
  jsonSchema: string | null; // JSON-LD injected on /g/* pages
  author: string | null; // display name of the authoring user
  authorUrl: string | null; // link to the author's staff page
}

/** Position image on a GeoCategory (PRIMARY/STATE/CITY) with the WP-style
 *  asset text (title/alt/caption from the Media Library edit drawer). */
export interface CatalogCategoryImage {
  imageAssetId: string;
  title: string | null;
  alt: string | null;
  caption: string | null;
}

export interface CatalogRegion {
  id: string;
  state: string; // "CA"
  stateFull: string; // "California"
  city: string | null; // null = state row
  areaPart: "NORTHERN" | "SOUTHERN" | "EASTERN" | "WESTERN" | "CENTRAL" | null;
  slug: string; // legacy DomainKey, e.g. "San-Diego-California-CA"
  custom1: string | null; // region-authored intro, tokens allowed
  custom2: string | null;
  priority: number;
}

export interface CatalogRegionWidget {
  title: string;
  tokenName: string;
  content: string;
  position: number;
}

/** Per-category, per-state/area overrides — legacy tblSearchCategoryRegionContent. */
export interface CategoryRegionContent {
  categoryId: string;
  state: string;
  areaPart: "ALL" | "NORTHERN" | "SOUTHERN" | "EASTERN" | "WESTERN" | "CENTRAL";
  regionId?: string; // exact city override; absent for state/area rows
  text: string; // tokens allowed
  faq?: Array<{ q: string; a: string }>; // [{q, a}] tokens allowed
}

export interface CatalogListing {
  id: string;
  title: string;
  slug: string; // unique
  domainKey: string | null; // drives exclusion matching
  companyName: string | null;
  city: string | null;
  state: string | null;
  summary: string | null;
  phone: string | null;
  website: string | null;
  avatarImage: string | null;
  tier: ListingTier;
  status: ListingStatus;
  freeGraceUntil: Date | null;
  paymentGraceUntil: Date | null;
  isLandingPage: boolean;
  createdAt: Date;
}

export interface CategoryRegionContentQuery {
  categoryId: string;
  /** Omit to fetch every state's rows for the category. */
  state?: string;
  /** Include exact city/region overrides alongside the state/area rows. */
  regionId?: string;
}

/** A candidate listing with its linked region ids (ListingRegion "Nearby Areas"). */
export interface CategoryListingCandidate {
  listing: CatalogListing;
  regionIds: string[];
}

export interface CatalogRepo {
  getCategories(): Promise<CatalogCategory[]>;
  getCategoryBySlug(slug: string): Promise<CatalogCategory | null>;
  getRegions(): Promise<CatalogRegion[]>;
  getRegionBySlug(slug: string): Promise<CatalogRegion | null>;
  /** State + city regions under a parent category, per-state index. */
  getChildRegions(categoryId: string, state: string): Promise<CatalogRegion[]>;
  getCategoryRegionContent(query: CategoryRegionContentQuery): Promise<CategoryRegionContent[]>;
  /** Candidate listings for a category × region (visibility applied by caller). */
  getListingsByCategoryAndRegion(
    categoryId: string,
    regionId: "ALL" | string,
  ): Promise<CatalogListing[]>;
  /**
   * All candidate listings for a category with their region links, in one round
   * trip — input for pagination index checks (lib/directory/indexGate.ts).
   * Visibility is NOT applied here; the gate runs the same filterVisibleListings
   * pipeline the pages use so counts can never disagree with what renders.
   */
  getCategoryListingCandidates(categoryId: string): Promise<CategoryListingCandidate[]>;
  /** Admin-managed opt-out list, fed straight into the visibility gate. */
  getExclusions(): Promise<ExclusionRule[]>;
  /**
   * Image for a category position (PRIMARY on the parent page, STATE/CITY on
   * region pages). With `regionId`, a region-specific row wins over the
   * category-level one (bulk geo-image admin can pin images to a region).
   */
  getCategoryImage(
    categoryId: string,
    position: "PRIMARY" | "STATE" | "CITY",
    regionId?: string | null,
  ): Promise<CatalogCategoryImage | null>;
  /** Global Region Widgets (tokens available in all Region Content Box 1/2). */
  getGlobalRegionWidgets?(): Promise<CatalogRegionWidget[]>;
}

/* ------------------------------------------------------------------ Mock seed
 * Models the real masternet.org sample data (clearviewhorizon.com + cats/regions),
 * sufficient to render and exercise every page during Phase 1.
 * ------------------------------------------------------------------ */

const REGIONS: CatalogRegion[] = [
  {
    id: "CA",
    state: "CA",
    stateFull: "California",
    city: null,
    areaPart: null,
    slug: "California-CA",
    custom1:
      "<h3>Christian Programs for Troubled Teen Girls {{in region}}</h3><p>Families searching {{in region}} for a Christ-centered program will find proven residential options here. {{maingeocontentfeturedimage}}</p>",
    custom2: null,
    priority: 1,
  },
  {
    id: "CA-San-Diego",
    state: "CA",
    stateFull: "California",
    city: "San Diego",
    areaPart: "SOUTHERN",
    slug: "San-Diego-California-CA",
    custom1: "<p>San Diego families {{in region}} have trusted these programs for generations. {{thanksgiving}}</p>",
    custom2: null,
    priority: 2,
  },
  {
    id: "VA",
    state: "VA",
    stateFull: "Virginia",
    city: null,
    areaPart: null,
    slug: "Virginia-VA",
    custom1: "<h3>Christian Programs for Troubled Teen Girls {{in region}}</h3><p>Virginia families {{in region}} find care close to home.</p>",
    custom2: null,
    priority: 1,
  },
  {
    id: "TX",
    state: "TX",
    stateFull: "Texas",
    city: null,
    areaPart: null,
    slug: "Texas-TX",
    custom1: null, // no content → not listed in the state index
    custom2: null,
    priority: 99,
  },
];

const DEFAULT_CATEGORY_SEO: Pick<
  CatalogCategory,
  | "seoTitle"
  | "metaDesc"
  | "metaKeywords"
  | "focusKeyphrase"
  | "ogImage"
  | "canonicalUrl"
  | "robotsIndex"
  | "robotsFollow"
  | "jsonSchema"
> = {
  seoTitle: null,
  metaDesc: null,
  metaKeywords: [],
  focusKeyphrase: null,
  ogImage: null,
  canonicalUrl: null,
  robotsIndex: true,
  robotsFollow: true,
  jsonSchema: null,
};

const CATEGORIES: CatalogCategory[] = [
  {
    id: "cat-wilderness",
    slug: "wilderness-therapy",
    title: "Wilderness Therapy for Troubled Teen Girls",
    parentSlug: null,
    ...DEFAULT_CATEGORY_SEO,
    seoTitle: "Wilderness Therapy for Troubled Teen Girls {{in region}}",
    description:
      "Wilderness therapy programs help girls {{in region}} rebuild confidence and trust in a Christ-centered outdoor setting. {{maingeocontentfeturedimage}}",
    stateInit:
      "Find wilderness therapy programs for girls {{in region}} — safe, faith-based and staffed by licensed counselors.",
    stateDesc:
      "Our {{region}} wilderness therapy directory lists programs that combine clinical care with the healing power of creation. {{stategeocontentfeturedimage}}",
    cityInit:
      "Families {{from region}} searching for wilderness therapy will find vetted Christian programs below.",
    cityDesc: "Compare wilderness therapy options serving the {{region}} area. {{citygeocontentfeturedimage}}",
    faq: [],
    author: null,
    authorUrl: null,
  },
  {
    id: "cat-boarding",
    slug: "christian-boarding-schools",
    title: "Christian Boarding Schools for Troubled Girls",
    parentSlug: null,
    ...DEFAULT_CATEGORY_SEO,
    description:
      "Christian boarding schools {{in region}} provide structure, academics and spiritual growth for struggling teen girls.",
    stateInit:
      "Explore accredited Christian boarding schools for girls {{in region}} and nearby states.",
    stateDesc: "A directory of faith-based boarding schools serving {{region}}.",
    cityInit: "Christian boarding schools for girls {{near region}} are listed below.",
    cityDesc: null,
    faq: [],
    author: null,
    authorUrl: null,
  },
];

const REGION_CONTENT: CategoryRegionContent[] = [
  {
    categoryId: "cat-wilderness",
    state: "CA",
    areaPart: "SOUTHERN",
    text: "<p>Wilderness therapy programs {{in region}} in Southern California combine desert and coastal trail time with therapy sessions — a fit for families who want outdoor structure without leaving the state. Ask about heat protocols, licensing and how school work is handled on trail.</p>",
    faq: [
      {
        q: "What does a wilderness therapy program {{in region}} cost?",
        a: "Cost depends on program length, clinical staffing and travel — plans typically run several months. Ask each program for a full fee schedule, what's included, and whether insurance or financial aid applies. Compare total cost of care, not just the sticker price.",
      },
      {
        q: "How long do wilderness therapy programs last?",
        a: "Most programs structure care in phases — assessment, field work and transition — commonly measured in weeks to a few months. The right length depends on your teen's needs; ask how each program decides when a student is ready to step down.",
      },
      {
        q: "Is wilderness therapy safe for teens?",
        a: "Safety depends on accreditation, staff ratios, clinical supervision and emergency protocols. Ask each program about medical staffing, weather procedures, how families are updated while crews are in the field, and how progress is documented.",
      },
    ],
  },
];

const CITY_INTRO_CONTENT: CategoryRegionContent[] = [
  {
    categoryId: "cat-wilderness",
    state: "CA",
    areaPart: "SOUTHERN",
    regionId: "CA-San-Diego",
    text: "<p>Unique city intro for {{catName}} in {{region}}.</p>",
    faq: [
      {
        q: "What does a wilderness therapy program {{in region}} cost?",
        a: "Cost depends on program length, clinical staffing and travel — plans typically run several months. Ask each program for a full fee schedule, what's included, and whether insurance or financial aid applies. Compare total cost of care, not just the sticker price.",
      },
    ],
  },
];

const TODAY = new Date("2026-01-15T00:00:00Z");

const LISTINGS: CatalogListing[] = [
  {
    id: "l-clearview",
    title: "Clearview Horizon",
    slug: "clearview-horizon",
    domainKey: "clearview-horizon",
    companyName: "Clearview Horizon",
    city: "San Diego",
    state: "CA",
    summary:
      "Christ-centered residential treatment center for troubled teen girls, licensed in California and serving families {{in region}} for 25+ years.",
    phone: "(888) 984-6879",
    website: "https://www.clearviewhorizon.com/",
    avatarImage: null,
    tier: "PREMIUM",
    status: "LIVE",
    freeGraceUntil: null,
    paymentGraceUntil: null,
    isLandingPage: true,
    createdAt: TODAY,
  },
  {
    id: "l-hidden",
    title: "A Competitor, Inc.",
    slug: "a-competitor-inc",
    domainKey: "a-competitor-inc",
    companyName: "A Competitor Inc",
    city: "Sacramento",
    state: "CA",
    summary: "A program the operator has chosen not to display.",
    phone: null,
    website: null,
    avatarImage: null,
    tier: "SUPPRESSED", // admin opt-out — must never render
    status: "LIVE",
    freeGraceUntil: null,
    paymentGraceUntil: null,
    isLandingPage: true,
    createdAt: TODAY,
  },
  {
    id: "l-grace",
    title: "Grace Community Homes",
    slug: "grace-community-homes",
    domainKey: "grace-community-homes",
    companyName: "Grace Community Homes",
    city: "San Diego",
    state: "CA",
    summary: "Legacy free listing still inside its migration grace window.",
    phone: "(435) 899-9997",
    website: null,
    avatarImage: null,
    tier: "FREE",
    status: "LIVE",
    freeGraceUntil: new Date("2026-04-01T00:00:00Z"), // visible until grace expires
    paymentGraceUntil: null,
    isLandingPage: true,
    createdAt: TODAY,
  },
];

const LISTING_REGION_IDS: Record<string, string[]> = {
  "l-clearview": ["CA", "CA-San-Diego"],
  "l-grace": ["CA", "CA-San-Diego"],
  "l-hidden": ["CA"], // suppressed — never counted or rendered
};

export const catalogRepo: CatalogRepo = {
  async getCategories() {
    return CATEGORIES;
  },
  async getCategoryBySlug(slug) {
    return CATEGORIES.find((c) => c.slug === slug) ?? null;
  },
  async getRegions() {
    return REGIONS;
  },
  async getRegionBySlug(slug) {
    return REGIONS.find((r) => r.slug === slug) ?? null;
  },
  async getChildRegions(_categoryId, state) {
    return REGIONS.filter((r) => r.state === state && r.city !== null);
  },
  async getCategoryRegionContent({ categoryId, state, regionId }) {
    const rows = [...REGION_CONTENT, ...CITY_INTRO_CONTENT];
    return rows.filter(
      (c) =>
        c.categoryId === categoryId &&
        (!state || c.state === state) &&
        (!regionId || c.regionId === regionId || !c.regionId),
    );
  },
  async getListingsByCategoryAndRegion(_categoryId, regionId) {
    if (regionId === "ALL") return LISTINGS;
    return LISTINGS.filter((l) => (LISTING_REGION_IDS[l.id] ?? []).includes(regionId));
  },
  async getCategoryListingCandidates() {
    return LISTINGS.map((listing) => ({
      listing,
      regionIds: LISTING_REGION_IDS[listing.id] ?? [],
    }));
  },
  async getGlobalRegionWidgets() {
    return [
      { title: "Thanksgiving", tokenName: "thanksgiving", content: "<p>Seasonal content in {{region}}</p>", position: 0 },
    ];
  },
  async getCategoryImage(categoryId, position) {
    // Fixture: only wilderness-therapy carries images, one per position —
    // lets the wiring tests prove STATE/CITY/PRIMARY placement rules.
    const cat = CATEGORIES.find((c) => c.id === categoryId);
    if (!cat || cat.slug !== "wilderness-therapy") return null;
    const lower = position.toLowerCase();
    return {
      imageAssetId: `img-wilderness-${lower}`,
      title: `${position} image title`,
      alt: `alt for ${position} image`,
      caption: `caption for ${position} image`,
    };
  },
  async getExclusions() {
    return getMockExclusions();
  },
};

export async function getCatalogRepo(): Promise<CatalogRepo> {
  if (process.env.CATALOG_REPO === "prisma") {
    const { prismaCatalogRepo } = await import("./prismaCatalog");
    return prismaCatalogRepo;
  }
  return catalogRepo;
}