import type { HeroVariant, TemplateLayout } from "./types";
import type {
  ContainerSettings,
  ListingTemplateBlock,
  ListingHeroBlock,
  ListingAboutBlock,
  ListingDescriptionBlock,
  ListingDetailsBlock,
  ListingGalleryBlock,
  ListingVideoBlock,
  ListingMapBlock,
  ListingReviewsBlock,
  ListingReviewFormBlock,
  ListingContactFormBlock,
  ListingQuickFactsBlock,
  ListingHoursBlock,
  ListingAreasBlock,
  ListingCategoriesBlock,
  ListingSocialBlock,
  ListingClaimBlock,
  ListingStaffBlock,
  ListingPricingBlock,
  ListingLanguagesBlock,
  ListingFaqBlock,
  ListingStickyCtaBlock,
  ListingRelatedBlock,
} from "./tree-types";
import { DEFAULT_CONTAINER_SETTINGS } from "./tree-types";

/**
 * Built-in preset templates (tree model). Seeded into the DB (isPreset) on
 * first visit to the Listing Layouts admin; listings pick them like any
 * custom template. Every content string supports data-binding tokens
 * ({{title}}, {{city}}…); heading/title props connect to listing fields via
 * the bindings editor.
 *
 * Directory presets and Company presets are kept in separate lists so each
 * admin layout screen only shows the templates for its own page type.
 */

export interface PresetTemplate {
  name: string;
  slug: string;
  description: string;
  layout: TemplateLayout;
  heroVariant: HeroVariant;
  blocks: ListingTemplateBlock[];
  containerSettings: ContainerSettings;
}

/* ── Local factories (stable ids so preset JSON is deterministic) ───────── */

function hero(heroVariant: HeroVariant, prefix: string, showSummary = false): ListingHeroBlock {
  return {
    id: `${prefix}-hero`,
    type: "listingHero",
    props: {
      variant: heroVariant,
      showBreadcrumb: true,
      showCover: true,
      showAvatar: true,
      showBadges: true,
      showContact: true,
      showAddress: true,
      showSummary,
    },
  };
}

const about = (heading: string, prefix: string): ListingAboutBlock => ({
  id: `${prefix}-about`,
  type: "listingAbout",
  props: { heading },
});

const description = (heading: string, prefix: string): ListingDescriptionBlock => ({
  id: `${prefix}-description`,
  type: "listingDescription",
  props: { heading },
});

const details = (heading: string, prefix: string): ListingDetailsBlock => ({
  id: `${prefix}-details`,
  type: "listingDetails",
  props: {
    heading,
    items: ["categories", "areas", "specialties", "amenities", "certifications", "insurance", "hours"],
  },
});

const gallery = (limit: number, prefix: string): ListingGalleryBlock => ({
  id: `${prefix}-gallery`,
  type: "listingGallery",
  props: { limit, hideIfEmpty: true },
});

const video = (prefix: string): ListingVideoBlock => ({
  id: `${prefix}-video`,
  type: "listingVideo",
  props: { hideIfEmpty: true },
});

const map = (prefix: string): ListingMapBlock => ({
  id: `${prefix}-map`,
  type: "listingMap",
  props: { hideIfEmpty: true },
});

const reviews = (heading: string, limit: number, prefix: string): ListingReviewsBlock => ({
  id: `${prefix}-reviews`,
  type: "listingReviews",
  props: { heading, limit, showResponse: true, showCount: true, hideIfEmpty: true },
});

const reviewForm = (heading: string, prefix: string): ListingReviewFormBlock => ({
  id: `${prefix}-review-form`,
  type: "listingReviewForm",
  props: { heading },
});

const contactForm = (title: string, prefix: string): ListingContactFormBlock => ({
  id: `${prefix}-contact`,
  type: "listingContactForm",
  props: { title },
});

const quickFacts = (prefix: string): ListingQuickFactsBlock => ({
  id: `${prefix}-facts`,
  type: "listingQuickFacts",
  props: {},
});

const hours = (prefix: string): ListingHoursBlock => ({
  id: `${prefix}-hours`,
  type: "listingHours",
  props: { title: "Hours" },
});

const areas = (prefix: string): ListingAreasBlock => ({
  id: `${prefix}-areas`,
  type: "listingAreas",
  props: { title: "Areas Served" },
});

const categories = (prefix: string): ListingCategoriesBlock => ({
  id: `${prefix}-categories`,
  type: "listingCategories",
  props: { title: "Categories" },
});

const sections = (prefix: string): ListingTemplateBlock => ({
  id: `${prefix}-sections`,
  type: "listingSections" as never,
  props: { title: "Sections", hideIfEmpty: true },
}) as unknown as ListingTemplateBlock;

const topics = (prefix: string): ListingTemplateBlock => ({
  id: `${prefix}-topics`,
  type: "listingTopics" as never,
  props: { title: "Related Topics", hideIfEmpty: true },
}) as unknown as ListingTemplateBlock;

const social = (prefix: string): ListingSocialBlock => ({
  id: `${prefix}-social`,
  type: "listingSocial",
  props: { title: "Connect" },
});

const claim = (prefix: string): ListingClaimBlock => ({
  id: `${prefix}-claim`,
  type: "listingClaim",
  props: {},
});

const staff = (heading: string, prefix: string): ListingStaffBlock => ({
  id: `${prefix}-staff`,
  type: "listingStaff",
  props: { heading },
});

const pricing = (heading: string, prefix: string): ListingPricingBlock => ({
  id: `${prefix}-pricing`,
  type: "listingPricing",
  props: { heading, note: "Final quotes depend on the scope of work.", hideIfEmpty: true },
});

const languages = (heading: string, prefix: string): ListingLanguagesBlock => ({
  id: `${prefix}-languages`,
  type: "listingLanguages",
  props: { heading, hideIfEmpty: true },
});

const faq = (heading: string, prefix: string): ListingFaqBlock => ({
  id: `${prefix}-faq`,
  type: "listingFaq",
  props: {
    heading,
    items: [
      { question: "What services does {{title}} offer?", answer: "{{title}} lists its services and specialties on this page. Contact us to discuss your needs." },
      { question: "Which areas do you serve?", answer: "We work with clients in {{region}} and nearby areas. Ask us if your location is covered." },
      { question: "How do I get a quote?", answer: "Send a message with the contact form on this page. We reply within one business day." },
    ],
    hideIfEmpty: true,
  },
});

const stickyCta = (prefix: string): ListingStickyCtaBlock => ({
  id: `${prefix}-sticky-cta`,
  type: "listingStickyCta",
  props: { showCall: true, showEmail: true, showDirections: true },
});

const related = (heading: string, prefix: string): ListingRelatedBlock => ({
  id: `${prefix}-related`,
  type: "listingRelated",
  props: { heading, limit: 3, hideIfEmpty: true },
});

/** Wrap main + optional sidebar blocks in the standard 8+4 (or 12) section. */
function layoutSection(
  prefix: string,
  main: ListingTemplateBlock[],
  side: ListingTemplateBlock[],
): ListingTemplateBlock {
  const columns =
    side.length > 0
      ? [
          { id: `${prefix}-col-main`, span: 8, blocks: main as ListingTemplateBlock[] },
          { id: `${prefix}-col-side`, span: 4, blocks: side as ListingTemplateBlock[] },
        ]
      : [{ id: `${prefix}-col-main`, span: 12, blocks: main as ListingTemplateBlock[] }];

  return {
    id: `${prefix}-section`,
    type: "section",
    props: {
      rows: [
        {
          id: `${prefix}-row`,
          type: "row",
          props: {
            columns,
            gap: 24,
            align: "stretch",
            stackOnMobile: true,
            paddingY: 40,
            width: "full",
            fullWidth: true,
          },
        },
      ],
      width: "full",
      bgColor: undefined,
      bgImage: "",
      textColor: undefined,
      paddingTop: 40,
      paddingBottom: 40,
    },
  } as ListingTemplateBlock;
}

/** Full-width related-companies band. */
function relatedBand(prefix: string): ListingTemplateBlock {
  return layoutSection(`${prefix}-related-band`, [related("Related Companies", prefix)], []);
}

/* ── Directory Listing presets (/listing/[slug]) ────────────────────────── */

export const DIRECTORY_PRESET_TEMPLATES: PresetTemplate[] = [
  {
    name: "Directory Standard",
    slug: "directory-standard",
    description:
      "Full directory listing page: hero with summary, about, details, pricing, gallery, video, map, reviews, FAQ, and a contact-led sidebar with hours, areas, languages, and claim.",
    layout: "sidebar",
    heroVariant: "default",
    containerSettings: DEFAULT_CONTAINER_SETTINGS,
    blocks: [
      hero("default", "dir-standard", true),
      layoutSection(
        "dir-standard",
        [
          about("About {{title}}", "dir-standard"),
          details("Details", "dir-standard"),
          pricing("Pricing", "dir-standard"),
          gallery(6, "dir-standard"),
          video("dir-standard"),
          map("dir-standard"),
          reviews("Reviews", 5, "dir-standard"),
          reviewForm("Write a Review", "dir-standard"),
          faq("Frequently Asked Questions", "dir-standard"),
        ],
        [
          contactForm("Contact This Business", "dir-standard"),
          quickFacts("dir-standard"),
          hours("dir-standard"),
          areas("dir-standard"),
          categories("dir-standard"),
          languages("Languages & Payments", "dir-standard"),
          social("dir-standard"),
          claim("dir-standard"),
        ],
      ),
      relatedBand("dir-standard"),
      stickyCta("dir-standard"),
    ],
  },
  {
    name: "Service Quote",
    slug: "service-quote",
    description:
      "Lead-focused layout for service businesses: bold hero with summary, services and credentials details, pricing, gallery, reviews, FAQ, and a quote-request sidebar.",
    layout: "sidebar",
    heroVariant: "bold",
    containerSettings: DEFAULT_CONTAINER_SETTINGS,
    blocks: [
      hero("bold", "svc-quote", true),
      layoutSection(
        "svc-quote",
        [
          about("About {{title}}", "svc-quote"),
          details("Services & Credentials", "svc-quote"),
          pricing("Pricing", "svc-quote"),
          gallery(6, "svc-quote"),
          reviews("Customer Reviews", 5, "svc-quote"),
          faq("Frequently Asked Questions", "svc-quote"),
          reviewForm("Write a Review", "svc-quote"),
        ],
        [
          contactForm("Request a Quote", "svc-quote"),
          quickFacts("svc-quote"),
          hours("svc-quote"),
          areas("svc-quote"),
          categories("svc-quote"),
          social("svc-quote"),
          claim("svc-quote"),
        ],
      ),
      relatedBand("svc-quote"),
      stickyCta("svc-quote"),
    ],
  },
  {
    name: "Compact Text-First",
    slug: "compact-text-first",
    description:
      "Text-first layout for listings with little or no media: quiet hero with summary, about, details, reviews, FAQ, and a simple contact sidebar.",
    layout: "sidebar",
    heroVariant: "minimal",
    containerSettings: DEFAULT_CONTAINER_SETTINGS,
    blocks: [
      hero("minimal", "compact", true),
      layoutSection(
        "compact",
        [
          about("About {{title}}", "compact"),
          details("Details", "compact"),
          reviews("Reviews", 3, "compact"),
          reviewForm("Write a Review", "compact"),
          faq("Frequently Asked Questions", "compact"),
        ],
        [
          contactForm("Contact This Business", "compact"),
          quickFacts("compact"),
          hours("compact"),
          areas("compact"),
          categories("compact"),
          claim("compact"),
        ],
      ),
    ],
  },

  {
    name: "Abelo Creative Listing",
    slug: "abelo-creative-listing",
    description: "Custom Layout for Abelo Creative page Display",
    layout: "sidebar",
    heroVariant: "default",
    containerSettings: {
      wrap: "nowrap",
      cssId: "",
      width: "full",
      bgSize: "cover",
      gapCol: 0,
      gapRow: 0,
      margin: { top: 0, left: 0, right: 0, bottom: 0 },
      zindex: 0,
      padding: { top: 0, left: 0, right: 0, bottom: 0 },
      bgRepeat: "no-repeat",
      maxWidth: 1200,
      direction: "column",
      minHeight: 0,
      alignItems: "stretch",
      bgPosition: "center center",
      cssClasses: "",
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      justifyContent: "flex-start",
      overlayOpacity: 0,
    },
    blocks: [
      {
        id: "default-listing-hero",
        type: "listingHero",
        props: { variant: "default", showCover: true, showAvatar: true, showBadges: true, showAddress: true, showContact: true, showSummary: false, showBreadcrumb: true },
      },
      {
        id: "default-listing-section",
        type: "section",
        props: {
          rows: [
            {
              id: "default-listing-row",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "full",
                columns: [
                  {
                    id: "default-listing-col-main",
                    span: 8,
                    blocks: [
                      {
                        id: "default-listing-about",
                        type: "listingAbout",
                        props: { heading: "About Abelo Creative Listing" },
                      },
                      {
                        id: "default-listing-description",
                        type: "listingDescription",
                        props: { heading: "Description" },
                      },
                      {
                        id: "default-listing-details",
                        type: "listingDetails",
                        props: {
                          items: ["categories", "areas", "specialties", "amenities", "certifications", "insurance", "hours"],
                          heading: "Details",
                        },
                      },
                      {
                        id: "default-listing-gallery",
                        type: "listingGallery",
                        props: { limit: 4, hideIfEmpty: true },
                      },
                      {
                        id: "default-listing-reviews",
                        type: "listingReviews",
                        props: { limit: 3, heading: "Reviews", showCount: true, hideIfEmpty: true, showResponse: true },
                      },
                      {
                        id: "default-listing-review-form",
                        type: "listingReviewForm",
                        props: { heading: "Write a Review" },
                      },
                    ],
                  },
                  {
                    id: "default-listing-col-side",
                    span: 4,
                    blocks: [
                      {
                        id: "default-listing-contact",
                        type: "listingContactForm",
                        props: { title: "Contact This Business" },
                      },
                      {
                        id: "default-listing-facts",
                        type: "listingQuickFacts",
                        props: {},
                      },
                      {
                        id: "default-listing-hours",
                        type: "listingHours",
                        props: { title: "Hours" },
                      },
                      {
                        id: "default-listing-areas",
                        type: "listingAreas",
                        props: { title: "Areas Served" },
                      },
                      {
                        id: "default-listing-categories",
                        type: "listingCategories",
                        props: { title: "Categories" },
                      },
                      {
                        id: "default-listing-social",
                        type: "listingSocial",
                        props: { title: "Connect" },
                      },
                      {
                        id: "default-listing-claim",
                        type: "listingClaim",
                        props: {},
                      },
                    ],
                  },
                ],
                paddingY: 40,
                fullWidth: true,
                stackOnMobile: true,
              },
            },
          ],
          width: "full",
          bgImage: "",
          paddingTop: 40,
          paddingBottom: 40,
        },
      },
    ] as unknown as ListingTemplateBlock[],
  },
];

/* ── Company Listing presets (/LandingPage/[slug]) ──────────────────────── */

/** Tinted full-width review band used by the Signature preset. */
const signatureReviewBand = layoutSection(
  "signature-band",
  [reviews("Client Reviews", 6, "signature-band"), reviewForm("Write a Review", "signature-band")],
  [],
);
(signatureReviewBand.props as { bgColor?: string; paddingTop?: number; paddingBottom?: number }).bgColor = "#f8fafc";
(signatureReviewBand.props as { bgColor?: string; paddingTop?: number; paddingBottom?: number }).paddingTop = 56;
(signatureReviewBand.props as { bgColor?: string; paddingTop?: number; paddingBottom?: number }).paddingBottom = 56;

/**
 * Company landing pages get a Location card and a lead form below the template
 * from the page itself, so company presets keep the sidebar to info blocks and
 * do not add a second contact form.
 */
export const COMPANY_PRESET_TEMPLATES: PresetTemplate[] = [
  {
    name: "Company Profile",
    slug: "company-profile",
    description:
      "Full company landing page: corporate hero with summary, about, services, staff, pricing, gallery, video, map, FAQ, reviews, and a rich info sidebar.",
    layout: "sidebar",
    heroVariant: "corporate",
    containerSettings: DEFAULT_CONTAINER_SETTINGS,
    blocks: [
      hero("corporate", "company-profile", true),
      layoutSection(
        "company-profile",
        [
          about("About {{company_name}}", "company-profile"),
          description("What We Do", "company-profile"),
          details("Services & Specialties", "company-profile"),
          staff("Our Team", "company-profile"),
          pricing("Pricing", "company-profile"),
          gallery(8, "company-profile"),
          video("company-profile"),
          map("company-profile"),
          faq("Frequently Asked Questions", "company-profile"),
          reviews("Customer Reviews", 5, "company-profile"),
          reviewForm("Leave a Review", "company-profile"),
        ],
        [
          quickFacts("company-profile"),
          hours("company-profile"),
          areas("company-profile"),
          categories("company-profile"),
          languages("Languages & Payments", "company-profile"),
          topics("company-profile"),
          sections("company-profile"),
          social("company-profile"),
          claim("company-profile"),
        ],
      ),
      relatedBand("company-profile"),
      stickyCta("company-profile"),
    ],
  },
  {
    name: "Company Snapshot",
    slug: "company-snapshot",
    description:
      "Short company landing page: corporate hero with summary, about, services, team, details, reviews, and a compact info sidebar.",
    layout: "sidebar",
    heroVariant: "corporate",
    containerSettings: DEFAULT_CONTAINER_SETTINGS,
    blocks: [
      hero("corporate", "company-snapshot", true),
      layoutSection(
        "company-snapshot",
        [
          about("About {{company_name}}", "company-snapshot"),
          description("What We Do", "company-snapshot"),
          staff("Our Team", "company-snapshot"),
          details("Company Details", "company-snapshot"),
          reviews("Customer Reviews", 5, "company-snapshot"),
        ],
        [
          quickFacts("company-snapshot"),
          hours("company-snapshot"),
          areas("company-snapshot"),
          categories("company-snapshot"),
          sections("company-snapshot"),
          topics("company-snapshot"),
          social("company-snapshot"),
          claim("company-snapshot"),
        ],
      ),
    ],
  },
  {
    name: "Signature Company",
    slug: "signature-company",
    description:
      "Elegant full company profile: cover hero with logo, badges and summary, then about, services, gallery, video, staff and map, with an info sidebar and a tinted reviews band.",
    layout: "sidebar",
    heroVariant: "corporate",
    containerSettings: DEFAULT_CONTAINER_SETTINGS,
    blocks: [
      hero("corporate", "signature", true),
      layoutSection(
        "signature",
        [
          about("About {{company_name}}", "signature"),
          description("What We Do", "signature"),
          details("Services & Specialties", "signature"),
          gallery(8, "signature"),
          video("signature"),
          staff("Our Team", "signature"),
          pricing("Pricing", "signature"),
          map("signature"),
          faq("Frequently Asked Questions", "signature"),
        ],
        [
          quickFacts("signature"),
          hours("signature"),
          areas("signature"),
          categories("signature"),
          languages("Languages & Payments", "signature"),
          topics("signature"),
          sections("signature"),
          social("signature"),
          claim("signature"),
        ],
      ),
      signatureReviewBand,
      relatedBand("signature"),
      stickyCta("signature"),
    ],
  },

  {
    name: "Abelo Creative Marketing",
    slug: "abelo-creative-marketing",
    description: "Marketing landing Page for Abelo Creative",
    layout: "sidebar",
    heroVariant: "default",
    containerSettings: {
      wrap: "nowrap",
      cssId: "",
      width: "full",
      bgSize: "cover",
      gapCol: 0,
      gapRow: 0,
      margin: { top: 0, left: 0, right: 0, bottom: 0 },
      zindex: 0,
      padding: { top: 0, left: 0, right: 0, bottom: 0 },
      bgRepeat: "no-repeat",
      maxWidth: 1200,
      direction: "column",
      minHeight: 0,
      alignItems: "stretch",
      bgPosition: "center center",
      cssClasses: "",
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      justifyContent: "flex-start",
      overlayOpacity: 0,
    },
    blocks: [
      {
        id: "default-listing-hero",
        type: "listingHero",
        props: { variant: "default", showCover: true, showAvatar: true, showBadges: true, showAddress: true, showContact: true, showSummary: false, showBreadcrumb: true },
      },
      {
        id: "default-listing-section",
        type: "section",
        props: {
          rows: [
            {
              id: "default-listing-row",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "full",
                columns: [
                  {
                    id: "default-listing-col-main",
                    span: 8,
                    blocks: [
                      {
                        id: "default-listing-about",
                        type: "listingAbout",
                        props: { heading: "About" },
                      },
                      {
                        id: "default-listing-description",
                        type: "listingDescription",
                        props: { heading: "Description" },
                      },
                      {
                        id: "default-listing-details",
                        type: "listingDetails",
                        props: {
                          items: ["categories", "areas", "specialties", "amenities", "certifications", "insurance", "hours"],
                          heading: "Details",
                        },
                      },
                      {
                        id: "default-listing-gallery",
                        type: "listingGallery",
                        props: { limit: 4, hideIfEmpty: true },
                      },
                      {
                        id: "default-listing-reviews",
                        type: "listingReviews",
                        props: { limit: 3, heading: "Reviews", showCount: true, hideIfEmpty: true, showResponse: true },
                      },
                      {
                        id: "default-listing-review-form",
                        type: "listingReviewForm",
                        props: { heading: "Write a Review" },
                      },
                    ],
                  },
                  {
                    id: "default-listing-col-side",
                    span: 4,
                    blocks: [
                      {
                        id: "default-listing-contact",
                        type: "listingContactForm",
                        props: { title: "Contact This Business", textColor: "#af1212", fontFamily: "'Courier New', Courier, monospace" },
                      },
                      {
                        id: "default-listing-facts",
                        type: "listingQuickFacts",
                        props: {},
                      },
                      {
                        id: "default-listing-hours",
                        type: "listingHours",
                        props: { title: "Hours" },
                      },
                      {
                        id: "default-listing-areas",
                        type: "listingAreas",
                        props: { title: "Areas Served" },
                      },
                      {
                        id: "default-listing-categories",
                        type: "listingCategories",
                        props: { title: "Categories" },
                      },
                      {
                        id: "default-listing-social",
                        type: "listingSocial",
                        props: { title: "Connect" },
                      },
                      {
                        id: "default-listing-claim",
                        type: "listingClaim",
                        props: { bgType: "classic" },
                      },
                    ],
                  },
                ],
                paddingY: 40,
                fullWidth: true,
                stackOnMobile: true,
              },
            },
          ],
          width: "full",
          bgImage: "",
          paddingTop: 40,
          paddingBottom: 40,
        },
      },
    ] as unknown as ListingTemplateBlock[],
  },

  {
    name: "Abelo Creative",
    slug: "abelo-creative",
    description: "",
    layout: "sidebar",
    heroVariant: "default",
    containerSettings: {
      wrap: "nowrap",
      cssId: "",
      width: "full",
      bgSize: "cover",
      gapCol: 0,
      gapRow: 0,
      margin: { top: 0, left: 0, right: 0, bottom: 0 },
      zindex: 0,
      padding: { top: 0, left: 0, right: 0, bottom: 0 },
      bgRepeat: "no-repeat",
      maxWidth: 1200,
      direction: "column",
      minHeight: 0,
      alignItems: "stretch",
      bgPosition: "center center",
      cssClasses: "",
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      justifyContent: "flex-start",
      overlayOpacity: 0,
    },
    blocks: [
      {
        id: "default-listing-hero",
        type: "listingHero",
        props: { variant: "default", showCover: true, showAvatar: true, showBadges: true, showAddress: true, showContact: true, showSummary: false, showBreadcrumb: true },
      },
      {
        id: "default-listing-section",
        type: "section",
        props: {
          rows: [
            {
              id: "default-listing-row",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "full",
                columns: [
                  {
                    id: "default-listing-col-main",
                    span: 8,
                    blocks: [
                      {
                        id: "default-listing-about",
                        type: "listingAbout",
                        props: { heading: "About" },
                      },
                      {
                        id: "default-listing-description",
                        type: "listingDescription",
                        props: { heading: "Description" },
                      },
                      {
                        id: "default-listing-details",
                        type: "listingDetails",
                        props: {
                          items: ["categories", "areas", "specialties", "amenities", "certifications", "insurance", "hours"],
                          heading: "Details",
                        },
                      },
                      {
                        id: "default-listing-gallery",
                        type: "listingGallery",
                        props: { limit: 4, hideIfEmpty: true },
                      },
                      {
                        id: "default-listing-reviews",
                        type: "listingReviews",
                        props: { limit: 3, heading: "Reviews", showCount: true, hideIfEmpty: true, showResponse: true },
                      },
                      {
                        id: "default-listing-review-form",
                        type: "listingReviewForm",
                        props: { heading: "Write a Review" },
                      },
                    ],
                  },
                  {
                    id: "default-listing-col-side",
                    span: 4,
                    blocks: [
                      {
                        id: "default-listing-contact",
                        type: "listingContactForm",
                        props: { title: "Contact This Business" },
                      },
                      {
                        id: "default-listing-facts",
                        type: "listingQuickFacts",
                        props: {},
                      },
                      {
                        id: "default-listing-hours",
                        type: "listingHours",
                        props: { title: "Hours" },
                      },
                      {
                        id: "default-listing-areas",
                        type: "listingAreas",
                        props: { title: "Areas Served" },
                      },
                      {
                        id: "default-listing-categories",
                        type: "listingCategories",
                        props: { title: "Categories" },
                      },
                      {
                        id: "default-listing-social",
                        type: "listingSocial",
                        props: { title: "Connect" },
                      },
                      {
                        id: "default-listing-claim",
                        type: "listingClaim",
                        props: {},
                      },
                    ],
                  },
                ],
                paddingY: 40,
                fullWidth: true,
                stackOnMobile: true,
              },
            },
          ],
          width: "full",
          bgImage: "",
          paddingTop: 40,
          paddingBottom: 40,
        },
      },
    ] as unknown as ListingTemplateBlock[],
  },

  {
    name: "Company Listing Custo Template",
    slug: "company-listing-custo-template",
    description: "Custom Single Page template for Company Listing",
    layout: "sidebar",
    heroVariant: "default",
    containerSettings: {
      wrap: "nowrap",
      cssId: "",
      width: "full",
      bgSize: "cover",
      gapCol: 0,
      gapRow: 0,
      margin: { top: 0, left: 0, right: 0, bottom: 0 },
      zindex: 0,
      padding: { top: 0, left: 0, right: 0, bottom: 0 },
      bgRepeat: "no-repeat",
      maxWidth: 1200,
      direction: "column",
      minHeight: 0,
      alignItems: "stretch",
      bgPosition: "center center",
      cssClasses: "",
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      justifyContent: "flex-start",
      overlayOpacity: 0,
    },
    blocks: [
      {
        id: "default-listing-hero",
        type: "listingHero",
        props: { variant: "default", showCover: true, showAvatar: true, showBadges: true, showAddress: true, showContact: true, showSummary: false, showBreadcrumb: true },
      },
      {
        id: "default-listing-section",
        type: "section",
        props: {
          rows: [
            {
              id: "default-listing-row",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "full",
                columns: [
                  {
                    id: "default-listing-col-main",
                    span: 8,
                    blocks: [
                      {
                        id: "default-listing-about",
                        type: "listingAbout",
                        props: { heading: "About" },
                      },
                      {
                        id: "default-listing-description",
                        type: "listingDescription",
                        props: { heading: "Description" },
                      },
                      {
                        id: "default-listing-details",
                        type: "listingDetails",
                        props: {
                          items: ["categories", "areas", "specialties", "amenities", "certifications", "insurance", "hours"],
                          heading: "Details",
                        },
                      },
                      {
                        id: "default-listing-gallery",
                        type: "listingGallery",
                        props: { limit: 4, hideIfEmpty: true },
                      },
                      {
                        id: "default-listing-reviews",
                        type: "listingReviews",
                        props: { limit: 3, heading: "Reviews", showCount: true, hideIfEmpty: true, showResponse: true },
                      },
                      {
                        id: "default-listing-review-form",
                        type: "listingReviewForm",
                        props: { heading: "Write a Review" },
                      },
                    ],
                  },
                  {
                    id: "default-listing-col-side",
                    span: 4,
                    blocks: [
                      {
                        id: "default-listing-contact",
                        type: "listingContactForm",
                        props: { title: "Contact This Business" },
                      },
                      {
                        id: "default-listing-facts",
                        type: "listingQuickFacts",
                        props: {},
                      },
                      {
                        id: "default-listing-hours",
                        type: "listingHours",
                        props: { title: "Hours" },
                      },
                      {
                        id: "default-listing-areas",
                        type: "listingAreas",
                        props: { title: "Areas Served" },
                      },
                      {
                        id: "default-listing-categories",
                        type: "listingCategories",
                        props: { title: "Categories" },
                      },
                      {
                        id: "default-listing-social",
                        type: "listingSocial",
                        props: { title: "Connect" },
                      },
                      {
                        id: "default-listing-claim",
                        type: "listingClaim",
                        props: {},
                      },
                    ],
                  },
                ],
                paddingY: 40,
                fullWidth: true,
                stackOnMobile: true,
              },
            },
          ],
          width: "full",
          bgImage: "",
          paddingTop: 40,
          paddingBottom: 40,
        },
      },
    ] as unknown as ListingTemplateBlock[],
  },

  {
    name: "Company Listing Custom Template",
    slug: "company-listing-custom-template",
    description: "Company Listing Custom Template",
    layout: "sidebar",
    heroVariant: "default",
    containerSettings: {
      wrap: "nowrap",
      cssId: "",
      width: "full",
      bgSize: "cover",
      gapCol: 0,
      gapRow: 0,
      margin: { top: 0, left: 0, right: 0, bottom: 0 },
      zindex: 0,
      padding: { top: 0, left: 0, right: 0, bottom: 0 },
      bgRepeat: "no-repeat",
      maxWidth: 1200,
      direction: "column",
      minHeight: 0,
      alignItems: "stretch",
      bgPosition: "center center",
      cssClasses: "",
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      justifyContent: "flex-start",
      overlayOpacity: 0,
    },
    blocks: [
      {
        id: "default-company-hero",
        type: "listingHero",
        props: { variant: "corporate", showCover: true, showAvatar: true, showBadges: true, showAddress: true, showContact: true, showSummary: false, showBreadcrumb: true },
      },
      {
        id: "default-company-section",
        type: "section",
        props: {
          rows: [
            {
              id: "default-company-row",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "full",
                columns: [
                  {
                    id: "default-company-col-main",
                    span: 8,
                    blocks: [
                      {
                        id: "default-company-about",
                        type: "listingAbout",
                        props: { heading: "About {{company_name}}" },
                      },
                      {
                        id: "default-company-description",
                        type: "listingDescription",
                        props: { heading: "Services & Details" },
                      },
                      {
                        id: "default-company-details",
                        type: "listingDetails",
                        props: {
                          items: ["categories", "areas", "specialties", "amenities", "certifications", "insurance", "hours"],
                          heading: "Company Details",
                        },
                      },
                      {
                        id: "default-company-gallery",
                        type: "listingGallery",
                        props: { limit: 9, hideIfEmpty: true },
                      },
                      {
                        id: "default-company-video",
                        type: "listingVideo",
                        props: { hideIfEmpty: true },
                      },
                      {
                        id: "default-company-map",
                        type: "listingMap",
                        props: { hideIfEmpty: true },
                      },
                      {
                        id: "default-company-reviews",
                        type: "listingReviews",
                        props: { limit: 5, heading: "Customer Reviews", showCount: true, hideIfEmpty: true, showResponse: true },
                      },
                      {
                        id: "default-company-review-form",
                        type: "listingReviewForm",
                        props: { heading: "Leave a Review" },
                      },
                    ],
                  },
                  {
                    id: "default-company-col-side",
                    span: 4,
                    blocks: [
                      {
                        id: "default-company-contact",
                        type: "listingContactForm",
                        props: { title: "Request a Quote" },
                      },
                      {
                        id: "default-company-facts",
                        type: "listingQuickFacts",
                        props: {},
                      },
                      {
                        id: "default-company-hours",
                        type: "listingHours",
                        props: { title: "Hours" },
                      },
                      {
                        id: "default-company-areas",
                        type: "listingAreas",
                        props: { title: "Areas Served" },
                      },
                      {
                        id: "default-company-categories",
                        type: "listingCategories",
                        props: { title: "Categories" },
                      },
                      {
                        id: "default-company-sections",
                        type: "listingSections",
                        props: { title: "Sections", hideIfEmpty: true },
                      },
                      {
                        id: "default-company-topics",
                        type: "listingTopics",
                        props: { title: "Topics", hideIfEmpty: true },
                      },
                      {
                        id: "default-company-social",
                        type: "listingSocial",
                        props: { title: "Connect" },
                      },
                      {
                        id: "default-company-claim",
                        type: "listingClaim",
                        props: {},
                      },
                    ],
                  },
                ],
                paddingY: 40,
                fullWidth: true,
                stackOnMobile: true,
              },
            },
          ],
          width: "full",
          bgImage: "",
          paddingTop: 40,
          paddingBottom: 40,
        },
      },
    ] as unknown as ListingTemplateBlock[],
  },
];

/** All built-in presets (directory + company). Kept for callers that need the full list. */
export const PRESET_TEMPLATES: PresetTemplate[] = [
  ...DIRECTORY_PRESET_TEMPLATES,
  ...COMPANY_PRESET_TEMPLATES,
];
