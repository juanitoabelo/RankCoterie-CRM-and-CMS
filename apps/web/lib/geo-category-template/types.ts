/**
 * Geo Category Template Builder — Block Types
 *
 * Extends the page builder block system for GeoCategory single-page templates
 * with specialized blocks for directory content (hero, region nav, listings,
 * FAQ, sidebar widgets).
 */

import type {
  BlockBase,
  RowBlock,
  SectionBlock,
  HeroBlock,
  TextBlock,
  ImageBlock,
  CtaBlock,
  FeaturesBlock,
  ButtonBlock,
  EmbedBlock,
  FaqBlock,
  TestimonialBlock,
  SpacerBlock,
  DividerBlock,
  HeadingBlock,
  ListBlock,
  SliderBlock,
  ContentGridBlock,
  IconListBlock,
  GoogleMapBlock,
  ProductGridBlock,
  VideoBlock,
  StyleBreakpoints,
  RowLayout,
} from "../page-builder/types";
import { createBlock, ROW_LAYOUTS } from "../page-builder/types";

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Container Settings (wraps the entire geo category template)                */
/* ──────────────────────────────────────────────────────────────────────────── */

export type { SpacingValues } from "../spacing";
import type { SpacingValues } from "../spacing";

export type GeoPageKind = "parent" | "state" | "city";
export type GeoBlockShowOn = GeoPageKind | "all";
export interface GeoBlockVisibilityProps {
  showOn?: GeoBlockShowOn;
}

export interface ContainerSettings {
  width: "full" | "boxed";
  maxWidth: number;
  minHeight: number;
  direction: "row" | "column";
  justifyContent: "flex-start" | "center" | "flex-end" | "space-between" | "space-around" | "space-evenly";
  alignItems: "stretch" | "flex-start" | "center" | "flex-end";
  gapCol: number;
  gapRow: number;
  wrap: "nowrap" | "wrap";

  bgColor?: string;
  bgImage?: string;
  bgPosition?: string;
  bgSize?: string;
  bgRepeat?: string;
  overlayColor?: string;
  overlayOpacity?: number;
  borderStyle: "none" | "solid" | "dashed" | "dotted";
  borderWidth: number;
  borderColor?: string;
  borderRadius: number;

  margin: SpacingValues;
  padding: SpacingValues;
  zindex: number;
  cssId: string;
  cssClasses: string;
}

export const DEFAULT_CONTAINER_SETTINGS: ContainerSettings = {
  width: "full",
  maxWidth: 1200,
  minHeight: 0,
  direction: "column",
  justifyContent: "flex-start",
  alignItems: "stretch",
  gapCol: 0,
  gapRow: 0,
  wrap: "nowrap",
  bgColor: undefined,
  bgImage: undefined,
  bgPosition: "center center",
  bgSize: "cover",
  bgRepeat: "no-repeat",
  overlayColor: undefined,
  overlayOpacity: 0,
  borderStyle: "none",
  borderWidth: 0,
  borderColor: undefined,
  borderRadius: 0,
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  padding: { top: 0, right: 0, bottom: 0, left: 0 },
  zindex: 0,
  cssId: "",
  cssClasses: "",
};

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Geo-Specific Block Types                                                   */
/* ──────────────────────────────────────────────────────────────────────────── */

export interface GeoHeroBlock extends BlockBase {
  type: "geoHero";
  props: GeoBlockVisibilityProps & {
    layout: "standard" | "centered" | "banner";
    showImage: boolean;
    showBreadcrumb: boolean;
    showDescription: boolean;
    imagePosition?: "after-title" | "after-description";
    heading?: string;
    subheading?: string;
    image?: string;
    bgImage?: string;
    bgColor?: string;
    textColor?: string;
    overlayColor?: string;
    overlayOpacity?: number;
    style?: StyleBreakpoints;
  };
}

export interface GeoContentBlock extends BlockBase {
  type: "geoContent";
  props: GeoBlockVisibilityProps & {
    showHeading: boolean;
    heading?: string;
    content?: string;
    maxWidth?: number;
    style?: StyleBreakpoints;
  };
}

export interface GeoBoundContentBlock extends BlockBase {
  type: "geoBoundContent";
  props: GeoBlockVisibilityProps & {
    source: string;
    blockName?: string;
    showHeading: boolean;
    heading?: string;
    content?: string;
    maxWidth?: number;
    style?: StyleBreakpoints;
  };
}

export interface GeoRegionNavBlock extends BlockBase {
  type: "geoRegionNav";
  props: GeoBlockVisibilityProps & {
    heading?: string;
    columns: 2 | 3 | 4;
    showCount: boolean;
    emptyMessage?: string;
    style?: StyleBreakpoints;
  };
}

export interface GeoStateDirectoryBlock extends BlockBase {
  type: "geoStateDirectory";
  props: GeoBlockVisibilityProps & {
    heading?: string;
    emptyMessage?: string;
    style?: StyleBreakpoints;
  };
}

export interface GeoCityDirectoryBlock extends BlockBase {
  type: "geoCityDirectory";
  props: GeoBlockVisibilityProps & {
    heading?: string;
    emptyMessage?: string;
    style?: StyleBreakpoints;
  };
}

export interface GeoListingsBlock extends BlockBase {
  type: "geoListings";
  props: GeoBlockVisibilityProps & {
    heading?: string;
    limit: number;
    columnsDesktop: 1 | 2 | 3;
    showImage: boolean;
    showDescription: boolean;
    showCount?: boolean;
    emptyMessage?: string;
    style?: StyleBreakpoints;
  };
}

export interface GeoFaqBlock extends BlockBase {
  type: "geoFaq";
  props: GeoBlockVisibilityProps & {
    heading?: string;
    style?: StyleBreakpoints;
  };
}

/** City chips for a state page — the legacy "Cities in {state}" pill links. */
export interface GeoRegionChipsBlock extends BlockBase {
  type: "geoRegionChips";
  props: GeoBlockVisibilityProps & {
    heading?: string;
    showHeading: boolean;
    style?: StyleBreakpoints;
  };
}

/** Sort / tier / rating bar — the legacy region filter bar (region pages only). */
export interface GeoFilterBarBlock extends BlockBase {
  type: "geoFilterBar";
  props: GeoBlockVisibilityProps & {
    style?: StyleBreakpoints;
  };
}

export interface GeoCategoryAuthorBlock extends BlockBase {
  type: "geoCategoryAuthor";
  props: GeoBlockVisibilityProps & {
    heading?: string;
    label?: string;
    style?: StyleBreakpoints;
  };
}

export type GeoSidebarWidget =
  | { type: "states"; heading?: string; limit?: number }
  | { type: "listings"; heading?: string; limit?: number }
  | { type: "faq"; heading?: string; limit?: number }
  | { type: "topics"; heading?: string; limit?: number }
  | { type: "custom"; heading?: string; content?: string };

export interface GeoSidebarBlock extends BlockBase {
  type: "geoSidebar";
  props: GeoBlockVisibilityProps & {
    widgets: GeoSidebarWidget[];
    visible?: boolean;
    width?: number;
    style?: StyleBreakpoints;
  };
}

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Geo Category Template Block Union                                          */
/* ──────────────────────────────────────────────────────────────────────────── */

export type GeoCategoryTemplateBlock =
  | GeoHeroBlock
  | GeoContentBlock
  | GeoBoundContentBlock
  | GeoRegionNavBlock
  | GeoStateDirectoryBlock
  | GeoCityDirectoryBlock
  | GeoListingsBlock
  | GeoFaqBlock
  | GeoSidebarBlock
  | GeoRegionChipsBlock
  | GeoFilterBarBlock
  | GeoCategoryAuthorBlock
  | HeroBlock
  | TextBlock
  | ImageBlock
  | CtaBlock
  | FeaturesBlock
  | ButtonBlock
  | EmbedBlock
  | FaqBlock
  | TestimonialBlock
  | SpacerBlock
  | DividerBlock
  | HeadingBlock
  | ListBlock
  | SliderBlock
  | ContentGridBlock
  | IconListBlock
  | GoogleMapBlock
  | ProductGridBlock
  | VideoBlock
  | RowBlock
  | SectionBlock;

export type GeoCategoryTemplateBlockType = GeoCategoryTemplateBlock["type"];

/* ──────────────────────────────────────────────────────────────────────────── */
/*  All Allowed Block Types (Geo Category Template Builder)                    */
/* ──────────────────────────────────────────────────────────────────────────── */

export const GEO_TEMPLATE_LEAF_BLOCK_TYPES: GeoCategoryTemplateBlockType[] = [
  // Geo-specific
  "geoHero",
  "geoContent",
  "geoBoundContent",
  "geoRegionNav",
  "geoStateDirectory",
  "geoCityDirectory",
  "geoListings",
  "geoFaq",
  "geoSidebar",
  "geoRegionChips",
  "geoCategoryAuthor",
  "geoFilterBar",
  // Standard blocks
  "hero",
  "text",
  "image",
  "cta",
  "features",
  "button",
  "embed",
  "faq",
  "testimonial",
  "spacer",
  "divider",
  "heading",
  "list",
  "slider",
  "contentGrid",
  "iconList",
  "googleMap",
  "productGrid",
  "video",
];

export const GEO_TEMPLATE_CONTAINER_BLOCK_TYPES: GeoCategoryTemplateBlockType[] = [
  "row",
  "section",
];

export const ALL_GEO_TEMPLATE_BLOCK_TYPES: GeoCategoryTemplateBlockType[] = [
  ...GEO_TEMPLATE_CONTAINER_BLOCK_TYPES,
  ...GEO_TEMPLATE_LEAF_BLOCK_TYPES,
];

export const GEO_TEMPLATE_ROW_LAYOUTS: RowLayout[] = ROW_LAYOUTS;

/** Default variation tags stored on GeoCategoryTemplate.layout. */
export type GeoTemplateLayout = "FULLWIDTH" | "SIDEBAR";

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Factory Functions                                                          */
/* ──────────────────────────────────────────────────────────────────────────── */

export function createGeoCategoryTemplateBlock(
  type: GeoCategoryTemplateBlockType,
): GeoCategoryTemplateBlock {
  switch (type) {
    case "geoHero":
      return {
        id: crypto.randomUUID(),
        type: "geoHero",
        props: {
          showOn: "all",
          layout: "standard",
          showImage: true,
          showBreadcrumb: true,
          showDescription: true,
          imagePosition: "after-title",
        },
      } as GeoHeroBlock;

    case "geoContent":
      return {
        id: crypto.randomUUID(),
        type: "geoContent",
        props: {
          showOn: "all",
          showHeading: false,
          heading: "Overview",
          content: "",
          maxWidth: 760,
        },
      } as GeoContentBlock;

    case "geoBoundContent":
      return {
        id: crypto.randomUUID(),
        type: "geoBoundContent",
        props: {
          showOn: "all",
          source: "category.parentContent",
            blockName: "",
            showHeading: false,
          heading: "",
          content: "",
          maxWidth: 760,
        },
      } as GeoBoundContentBlock;

    case "geoRegionNav":
      return {
        id: crypto.randomUUID(),
        type: "geoRegionNav",
        props: {
          showOn: "all",
          heading: "Programs by state",
          columns: 3,
          showCount: false,
        },
      } as GeoRegionNavBlock;

    case "geoStateDirectory":
      return {
        id: crypto.randomUUID(),
        type: "geoStateDirectory",
        props: {
          showOn: "parent",
          heading: "For local resources, choose a state page below:",
        },
      } as GeoStateDirectoryBlock;

    case "geoCityDirectory":
      return {
        id: crypto.randomUUID(),
        type: "geoCityDirectory",
        props: {
          showOn: "state",
          heading: "For local resources, choose a city page in {{region}}:",
        },
      } as GeoCityDirectoryBlock;

    case "geoListings":
      return {
        id: crypto.randomUUID(),
        type: "geoListings",
        props: {
          showOn: "all",
          heading: "Featured programs",
          limit: 9,
          columnsDesktop: 3,
          showImage: true,
          showDescription: true,
        },
      } as GeoListingsBlock;

    case "geoFaq":
      return {
        id: crypto.randomUUID(),
        type: "geoFaq",
        props: {
          showOn: "all",
          heading: "Frequently asked questions",
        },
      } as GeoFaqBlock;

    case "geoSidebar":
      return {
        id: crypto.randomUUID(),
        type: "geoSidebar",
        props: {
          showOn: "all",
          visible: true,
          widgets: [
            { type: "states", heading: "Programs by state", limit: 12 },
            { type: "listings", heading: "Featured programs", limit: 5 },
            { type: "custom", heading: "About this directory", content: "<p>Hand-reviewed programs, updated regularly.</p>" },
          ],
          width: 320,
        },
      } as GeoSidebarBlock;

    case "geoRegionChips":
      return {
        id: crypto.randomUUID(),
        type: "geoRegionChips",
        props: {
          showOn: "state",
          showHeading: true,
        },
      } as GeoRegionChipsBlock;

    case "geoFilterBar":
      return {
        id: crypto.randomUUID(),
        type: "geoFilterBar",
        props: {},
      } as GeoFilterBarBlock;

    case "geoCategoryAuthor":
      return {
        id: crypto.randomUUID(),
        type: "geoCategoryAuthor",
        props: {
          showOn: "all",
          heading: "Author",
          label: "Written by",
        },
      } as GeoCategoryTemplateBlock;

    default:
      return createBlock(type) as GeoCategoryTemplateBlock;
  }
}

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Default Template Variations (Fullwidth + Right Sidebar)                    */
/* ──────────────────────────────────────────────────────────────────────────── */

const FULLWIDTH_ROW_ID = "geo-default-fullwidth-row";
const FULLWIDTH_COL_ID = "geo-default-fullwidth-col";

export const DEFAULT_GEO_FULLWIDTH_BLOCKS: GeoCategoryTemplateBlock[] = [
  {
    id: "geo-default-fullwidth-section",
    type: "section",
    props: {
      rows: [
        {
          id: FULLWIDTH_ROW_ID,
          type: "row",
          props: {
            columns: [
              {
                id: FULLWIDTH_COL_ID,
                span: 12,
                blocks: [
                  {
                    id: "geo-default-fullwidth-hero",
                    type: "geoHero",
                    props: {
                      layout: "standard",
                      showImage: true,
                      showBreadcrumb: true,
                      showDescription: true,
                    },
                  },
                  {
                    id: "geo-default-fullwidth-content",
                    type: "geoContent",
                    props: { showHeading: false, heading: "Overview", content: "", maxWidth: 760 },
                  },
                  {
                    id: "geo-default-fullwidth-nav",
                    type: "geoRegionNav",
                    props: { heading: "Programs by state", columns: 3, showCount: false },
                  },
                  {
                    id: "geo-default-fullwidth-faq",
                    type: "geoFaq",
                    props: { heading: "Frequently asked questions" },
                  },
                  {
                    id: "geo-default-fullwidth-chips",
                    type: "geoRegionChips",
                    props: { showOn: "state", showHeading: true },
                  },
                  {
                    id: "geo-default-fullwidth-filter",
                    type: "geoFilterBar",
                    props: { showOn: "city" },
                  },
                  {
                    id: "geo-default-fullwidth-listings",
                    type: "geoListings",
                    props: {
                      heading: "Featured programs",
                      limit: 9,
                      columnsDesktop: 3,
                      showImage: true,
                      showDescription: true,
                    },
                  },
                ],
              },
            ],
            gap: 24,
            align: "stretch",
            stackOnMobile: true,
            paddingY: 10,
            width: "full",
            fullWidth: true,
          },
        },
      ],
      width: "boxed",
      maxWidth: 1200,
      bgColor: undefined,
      bgImage: "",
      textColor: undefined,
      paddingTop: 10,
      paddingBottom: 10,
    },
  } as unknown as SectionBlock,
];

/** Separate, page-kind-aware content blocks so editors can place embeds or ads between them. */
export const DEFAULT_GEO_LEGACY_FLOW_BLOCKS: GeoCategoryTemplateBlock[] = [
  {
    id: "geo-legacy-flow-hero",
    type: "geoHero",
    props: {
      showOn: "all",
      layout: "banner",
      showImage: false,
      showBreadcrumb: true,
      showDescription: false,
      imagePosition: "after-title",
      bgImage: "",
      overlayColor: "#102a43",
      overlayOpacity: 55,
      bindings: { bgImage: "heroImage" },
    },
  } as unknown as GeoHeroBlock,
  {
    id: "geo-legacy-flow-parent-content",
    type: "geoBoundContent",
    props: {
      showOn: "parent",
      source: "category.parentContent",
      blockName: "Main GeoCategory Content",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-state-intro",
    type: "geoBoundContent",
    props: {
      showOn: "state",
      source: "category.stateAlternativeIntro",
      blockName: "State Alternative Intro",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-state-content",
    type: "geoBoundContent",
    props: {
      showOn: "state",
      source: "category.stateContent",
      blockName: "Static State Content",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-state-box-1",
    type: "geoBoundContent",
    props: {
      showOn: "state",
      source: "region.contentBox1",
      blockName: "State Region Content Box 1",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-state-box-2",
    type: "geoBoundContent",
    props: {
      showOn: "state",
      source: "region.contentBox2",
      blockName: "State Region Content Box 2",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-city-intro",
    type: "geoBoundContent",
    props: {
      showOn: "city",
      source: "category.cityAlternativeIntro",
      blockName: "City Alternative Intro",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-city-content",
    type: "geoBoundContent",
    props: {
      showOn: "city",
      source: "category.cityContent",
      blockName: "Static City Content",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-city-box-1",
    type: "geoBoundContent",
    props: {
      showOn: "city",
      source: "region.contentBox1",
      blockName: "City Region Content Box 1",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-city-box-2",
    type: "geoBoundContent",
    props: {
      showOn: "city",
      source: "region.contentBox2",
      blockName: "City Region Content Box 2",
      showHeading: false,
      maxWidth: 760,
    },
  } as GeoBoundContentBlock,
  {
    id: "geo-legacy-flow-region-nav",
    type: "geoRegionNav",
    props: { showOn: "parent", heading: "Programs by state", columns: 3, showCount: false },
  } as GeoRegionNavBlock,
  {
    id: "geo-legacy-flow-listings",
    type: "geoListings",
    props: {
      showOn: "all",
      heading: "Featured programs",
      limit: 9,
      columnsDesktop: 3,
      showImage: true,
      showDescription: true,
    },
  } as GeoListingsBlock,
  {
    id: "geo-legacy-flow-faq",
    type: "geoFaq",
    props: { showOn: "all", heading: "Frequently asked questions" },
  } as GeoFaqBlock,
];

const SIDEBAR_MAIN_COL_ID = "geo-default-sidebar-col-main";
const SIDEBAR_SIDE_COL_ID = "geo-default-sidebar-col-side";

export const DEFAULT_GEO_SIDEBAR_BLOCKS: GeoCategoryTemplateBlock[] = [
  {
    id: "geo-default-sidebar-section",
    type: "section",
    props: {
      rows: [
        {
          id: "geo-default-sidebar-row",
          type: "row",
          props: {
            columns: [
              {
                id: SIDEBAR_MAIN_COL_ID,
                span: 8,
                blocks: [
                  {
                    id: "geo-default-sidebar-hero",
                    type: "geoHero",
                    props: {
                      layout: "standard",
                      showImage: true,
                      showBreadcrumb: true,
                      showDescription: true,
                    },
                  },
                  {
                    id: "geo-default-sidebar-content",
                    type: "geoContent",
                    props: { showHeading: false, heading: "Overview", content: "", maxWidth: 760 },
                  },
                  {
                    id: "geo-default-sidebar-faq",
                    type: "geoFaq",
                    props: { heading: "Frequently asked questions" },
                  },
                  {
                    id: "geo-default-sidebar-chips",
                    type: "geoRegionChips",
                    props: { showOn: "state", showHeading: true },
                  },
                  {
                    id: "geo-default-sidebar-filter",
                    type: "geoFilterBar",
                    props: { showOn: "city" },
                  },
                  {
                    id: "geo-default-sidebar-listings",
                    type: "geoListings",
                    props: {
                      heading: "Featured programs",
                      limit: 6,
                      columnsDesktop: 2,
                      showImage: true,
                      showDescription: true,
                    },
                  },
                ],
              },
              {
                id: SIDEBAR_SIDE_COL_ID,
                span: 4,
                blocks: [
                  {
                    id: "geo-default-sidebar-sidebar",
                    type: "geoSidebar",
                    props: {
                      widgets: [
                        { type: "states", heading: "Programs by state", limit: 12 },
                        { type: "listings", heading: "Featured programs", limit: 5 },
                        { type: "custom", heading: "About this directory", content: "<p>Hand-reviewed programs, updated regularly.</p>" },
                      ],
                      width: 320,
                    },
                  },
                ],
              },
            ],
            gap: 32,
            align: "stretch",
            stackOnMobile: true,
            paddingY: 10,
            width: "full",
            fullWidth: true,
          },
        },
      ],
      width: "boxed",
      maxWidth: 1200,
      bgColor: undefined,
      bgImage: "",
      textColor: undefined,
      paddingTop: 10,
      paddingBottom: 10,
    },
  } as unknown as SectionBlock,
];

const RECOMMENDED_MAIN_COL_ID = "geo-recommended-col-main";
const RECOMMENDED_SIDE_COL_ID = "geo-recommended-col-side";

export const DEFAULT_GEO_RECOMMENDED_BLOCKS: GeoCategoryTemplateBlock[] = [
  {
    id: "geo-recommended-section",
    type: "section",
    props: {
      rows: [
        {
          id: "geo-recommended-row",
          type: "row",
          props: {
            columns: [
              {
                id: RECOMMENDED_MAIN_COL_ID,
                span: 8,
                blocks: [
                  {
                    id: "geo-recommended-hero",
                    type: "geoHero",
                    props: {
                      showOn: "all",
                      layout: "standard",
                      showImage: true,
                      showBreadcrumb: true,
                      showDescription: true,
                    },
                  },
                  {
                    id: "geo-recommended-content",
                    type: "geoContent",
                    props: {
                      showOn: "all",
                      showHeading: false,
                      heading: "About these programs",
                      content: "",
                      maxWidth: 760,
                    },
                  },
                  {
                    id: "geo-recommended-chips",
                    type: "geoRegionChips",
                    props: { showOn: "state", showHeading: true, heading: "Cities in {{region}}" },
                  },
                  {
                    id: "geo-recommended-faq",
                    type: "geoFaq",
                    props: { showOn: "all", heading: "Frequently asked questions" },
                  },
                  {
                    id: "geo-recommended-filter",
                    type: "geoFilterBar",
                    props: { showOn: "city" },
                  },
                  {
                    id: "geo-recommended-listings",
                    type: "geoListings",
                    props: {
                      showOn: "all",
                      heading: "Featured programs",
                      limit: 9,
                      columnsDesktop: 2,
                      showImage: true,
                      showDescription: true,
                      showCount: true,
                    },
                  },
                ],
              },
              {
                id: RECOMMENDED_SIDE_COL_ID,
                span: 4,
                blocks: [
                  {
                    id: "geo-recommended-sidebar",
                    type: "geoSidebar",
                    props: {
                      showOn: "all",
                      visible: true,
                      widgets: [
                        { type: "states", heading: "Programs by state", limit: 20 },
                        { type: "listings", heading: "Popular programs", limit: 5 },
                        { type: "faq", heading: "Quick answers", limit: 5 },
                        {
                          type: "custom",
                          heading: "About this directory",
                          content: "<p>Hand-reviewed programs, updated regularly.</p>",
                        },
                      ],
                      width: 320,
                    },
                  },
                ],
              },
            ],
            gap: 32,
            align: "stretch",
            stackOnMobile: true,
            paddingY: 10,
            width: "full",
            fullWidth: true,
          },
        },
      ],
      width: "boxed",
      maxWidth: 1200,
      bgColor: undefined,
      bgImage: "",
      textColor: undefined,
      paddingTop: 10,
      paddingBottom: 10,
    },
  } as unknown as SectionBlock,
];
