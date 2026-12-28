/**
 * Geo Category Template Builder — Built-in Presets
 *
 * Captured from the current Geo Category template list so every fresh install
 * gets the same fullwidth and sidebar variations. Existing rows are left
 * untouched so admin edits are kept.
 */

export interface GeoCategoryTemplatePreset {
  name: string;
  layout: "FULLWIDTH" | "SIDEBAR";
  isDefault: boolean;
  data: {
    blocks: unknown[];
    containerSettings: Record<string, unknown>;
  };
}

export const GEO_CATEGORY_TEMPLATE_PRESETS: GeoCategoryTemplatePreset[] = [
  {
    name: "Right Sidebar — Default",
    layout: "SIDEBAR",
    isDefault: false,
    data: {
      blocks: [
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
                      id: "geo-default-sidebar-col-main",
                      span: 8,
                      blocks: [
                        {
                          id: "geo-default-sidebar-hero",
                          type: "geoHero",
                          props: { layout: "standard", showImage: true, showBreadcrumb: true, showDescription: true, hideOnDesktop: false },
                        },
                        {
                          id: "geo-default-sidebar-content",
                          type: "geoContent",
                          props: { showHeading: false, heading: "Overview", content: "", maxWidth: 760 },
                        },
                        {
                          id: "38779587-49f0-400a-8148-979e3e5942b3",
                          type: "geoRegionNav",
                          props: { heading: "Programs by state", columns: 3, showCount: false },
                        },
                        {
                          id: "geo-default-sidebar-faq",
                          type: "geoFaq",
                          props: { heading: "Frequently asked questions" },
                        },
                        {
                          id: "geo-default-sidebar-listings",
                          type: "geoListings",
                          props: { heading: "Featured programs", limit: 6, columnsDesktop: 2, showImage: true, showDescription: true },
                        },
                      ],
                    },
                    {
                      id: "geo-default-sidebar-col-side",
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
                        {
                          id: "0912a263-d9d5-43f9-bbca-263da0a0f961",
                          type: "geoFilterBar",
                          props: {
                            padding: { top: 15, right: 15, bottom: 15, left: 15 },
                          },
                        },
                        {
                          id: "4e0bd2ac-adc1-4130-91d1-7d4d14e9604d",
                          type: "geoRegionChips",
                          props: {
                            showHeading: true,
                            padding: { top: 15, right: 15, bottom: 15, left: 15 },
                          },
                        },
                        {
                          id: "23b6c82d-b428-45c9-91a9-06f30cb60a30",
                          type: "productGrid",
                          props: {
                            heading: "Products",
                            columnsDesktop: 1,
                            columnsTablet: 1,
                            columnsMobile: 1,
                            productsPerPage: 4,
                            categoryId: "",
                            layout: "grid",
                            showCategoryFilter: false,
                            showExcerpt: true,
                            excerptLength: 150,
                            showFeaturedImage: true,
                            showPrice: true,
                            showRating: true,
                            showAddToCart: true,
                            showWishlist: true,
                            showCategory: true,
                            showPagination: false,
                            orderBy: "date",
                            sortOrder: "desc",
                            cardAnimation: "slideIn",
                            hoverEffect: "lift",
                            filterCategories: [],
                            filterAttributes: {},
                            minPrice: 0,
                            maxPrice: 0,
                            inStockOnly: false,
                            showSearch: false,
                            searchPlaceholder: "Search products...",
                            cardStyle: "shadow",
                            imageAspect: "16:9",
                            showSort: false,
                            showCount: false,
                            displayCondition: "always",
                            padding: { top: 10, right: 10, bottom: 10, left: 10 },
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
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
            padding: { top: 15, right: 15, bottom: 15, left: 15 },
          },
        },
        {
          id: "2e2d99e0-bbc6-4efa-a8c2-3f1644c49f42",
          type: "geoListings",
          props: { heading: "Featured programs", limit: 9, columnsDesktop: 3, showImage: true, showDescription: true },
        },
      ],
      containerSettings: {
        width: "full",
        maxWidth: 1200,
        minHeight: 0,
        direction: "column",
        justifyContent: "flex-start",
        alignItems: "stretch",
        gapCol: 0,
        gapRow: 0,
        wrap: "nowrap",
        bgPosition: "center center",
        bgSize: "cover",
        bgRepeat: "no-repeat",
        overlayOpacity: 0,
        borderStyle: "none",
        borderWidth: 0,
        borderRadius: 0,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        zindex: 0,
        cssId: "",
        cssClasses: "",
      },
    },
  },
  {
    name: "Fullwidth — Default",
    layout: "FULLWIDTH",
    isDefault: false,
    data: {
      blocks: [
        {
          id: "geo-default-fullwidth-section",
          type: "section",
          props: {
            rows: [
              {
                id: "geo-default-fullwidth-row",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "geo-default-fullwidth-col",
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
                            bindings: { image: "heroImage", bgColor: "heroImage" },
                            margin: { top: 0, right: 0, bottom: 30, left: 0 },
                          },
                        },
                        {
                          id: "geo-default-fullwidth-content",
                          type: "geoContent",
                          props: {
                            showHeading: false,
                            heading: "Overview",
                            content: "",
                            maxWidth: 0,
                            bindings: { content: "category.cityInit" },
                            displayCondition: "always",
                          },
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
                          id: "geo-default-fullwidth-listings",
                          type: "geoListings",
                          props: { heading: "Featured programs", limit: 9, columnsDesktop: 3, showImage: true, showDescription: true },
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
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
          },
        },
      ],
      containerSettings: {
        width: "boxed",
        maxWidth: 1200,
        minHeight: 0,
        direction: "column",
        justifyContent: "flex-start",
        alignItems: "stretch",
        gapCol: 0,
        gapRow: 0,
        wrap: "nowrap",
        bgPosition: "center center",
        bgSize: "cover",
        bgRepeat: "no-repeat",
        overlayOpacity: 0,
        borderStyle: "none",
        borderWidth: 0,
        borderRadius: 0,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        zindex: 0,
        cssId: "",
        cssClasses: "",
      },
    },
  },
  {
    name: "Recommended — Flexible Sidebar",
    layout: "SIDEBAR",
    isDefault: true,
    data: {
      blocks: [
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
                      id: "geo-recommended-col-main",
                      span: 12,
                      blocks: [
                        {
                          id: "f105d43f-b42c-41f6-89f2-f5d671f42593",
                          type: "row",
                          props: {
                            columns: [
                              {
                                id: "41f9c12e-c3cb-43c2-b588-370e5fee7c18",
                                span: 12,
                                blocks: [
                                  {
                                    id: "geo-recommended-hero",
                                    type: "geoHero",
                                    props: {
                                      showOn: "all",
                                      layout: "standard",
                                      showImage: false,
                                      showBreadcrumb: true,
                                      showDescription: false,
                                      imagePosition: "after-title",
                                      bindings: { heading: "category.title", image: "heroImage" },
                                      overlayOpacity: 75,
                                      elementStyles: {
                                        container: {
                                          md: { borderRadius: 0, backgroundColor: "transparent" },
                                        },
                                        heading: {
                                          md: { color: "#ffffff" },
                                        },
                                        breadcrumb: {
                                          md: { color: "#ffffff" },
                                        },
                                      },
                                    },
                                  },
                                ],
                              },
                            ],
                            gap: 0,
                            align: "middle",
                            stackOnMobile: true,
                            bgImage: "",
                            paddingY: 10,
                            width: "boxed",
                            fullWidth: true,
                            overlayOpacity: 0,
                            height: "minHeight",
                            minHeight: 500,
                            verticalAlign: "middle",
                          },
                        },
                      ],
                    },
                  ],
                  gap: 32,
                  align: "middle",
                  stackOnMobile: true,
                  paddingY: 10,
                  width: "full",
                  fullWidth: true,
                  bindings: { bgImage: "heroImage" },
                  height: "minHeight",
                  minHeight: 500,
                  overlayOpacity: 75,
                  verticalAlign: "middle",
                },
              },
            ],
            width: "full",
            maxWidth: 1200,
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
            verticalAlign: "middle",
            height: "default",
            minHeight: 500,
            gapCol: 0,
            overlayOpacity: 0,
          },
        },
        {
          id: "1518020b-9ecb-40fc-83e8-d2c99ca4d3bf",
          type: "section",
          props: {
            rows: [
              {
                id: "5e78a7dc-c56e-4454-8823-bd315b7ae417",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "66fd5486-7470-4de8-9afb-43df498b8422",
                      span: 8,
                      blocks: [
                        {
                          id: "7e4474cc-34cb-4342-b3a1-d6e0c9362953",
                          type: "geoBoundContent",
                          props: { showOn: "parent", source: "category.parentContent", blockName: "Main Geo Category Content", showHeading: false, heading: "", content: "", maxWidth: 1400 },
                        },
                        {
                          id: "65c38ac3-7140-4e6a-9e11-b14ac2a447df",
                          type: "geoContent",
                          props: { showOn: "all", showHeading: false, heading: "About these programs", content: "", maxWidth: 1400 },
                        },
                        {
                          id: "870df47d-4ff4-4649-a279-58425be4450b",
                          type: "geoRegionChips",
                          props: { showOn: "state", showHeading: true, heading: "Cities in {{region}}" },
                        },
                        {
                          id: "d1b61de0-9b7b-4885-8cdd-d904ee9422e4",
                          type: "geoFaq",
                          props: { showOn: "all", heading: "Frequently asked questions" },
                        },
                        {
                          id: "47392e74-7703-4c08-ae5b-8cd3645ce8af",
                          type: "geoCityDirectory",
                          props: { showOn: "state", heading: "For local resources, choose a city page in {{region}}:" },
                        },
                        {
                          id: "ace8202a-d82c-48bd-963e-9439701c61e8",
                          type: "geoStateDirectory",
                          props: { showOn: "parent", heading: "For local resources, choose a state page below:" },
                        },
                        {
                          id: "02a2edb1-b982-4242-b90c-58a16df4798f",
                          type: "geoFilterBar",
                          props: { showOn: "city" },
                        },
                        {
                          id: "4f5eb1ab-7792-4905-86af-3ebda42cc339",
                          type: "geoListings",
                          props: { showOn: "all", heading: "Featured programs", limit: 9, columnsDesktop: 2, showImage: true, showDescription: true, showCount: true },
                        },
                      ],
                    },
                    {
                      id: "2fd38278-74dc-4ec0-b84b-08dcad92a68f",
                      span: 4,
                      blocks: [
                        {
                          id: "aca2eb43-deb0-46f4-aa93-8fa2ea23913c",
                          type: "geoSidebar",
                          props: {
                            showOn: "all",
                            visible: true,
                            widgets: [
                              { type: "states", heading: "Programs by state", limit: 20 },
                              { type: "listings", heading: "Popular programs", limit: 5 },
                              { type: "faq", heading: "Quick answers", limit: 5 },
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
              {
                id: "e56d2a4c-4606-46a2-a2e2-706d7d7357f2",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "78f8d6ad-9680-4af1-afa3-0b92c9809902",
                      span: 12,
                      blocks: [
                        {
                          id: "41863096-9d5d-46f5-8f52-6c7b8ad65668",
                          type: "hero",
                          props: {
                            heading: "Welcome",
                            subheading: "Your subheading goes here",
                            bgColor: "#18181b",
                            textColor: "#ffffff",
                            bindings: { bgImage: "heroImage", heading: "category.title" },
                          },
                        },
                      ],
                    },
                  ],
                  gap: 24,
                  align: "stretch",
                  stackOnMobile: true,
                  bgImage: "",
                  paddingY: 10,
                  width: "full",
                  fullWidth: true,
                },
              },
            ],
            width: "boxed",
            maxWidth: 1200,
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
          },
        },
        {
          id: "52edbcff-dec6-4cb1-a0b0-ff1b8728bf45",
          type: "row",
          props: {
            columns: [
              {
                id: "0d71b8e6-86cc-40fa-9535-4f834e577dbe",
                span: 8,
                blocks: [
                  {
                    id: "42d70378-98bd-4179-9448-7e4a05f4d243",
                    type: "geoBoundContent",
                    props: { showOn: "parent", source: "category.parentContent", showHeading: false, heading: "", content: "", maxWidth: 1400, blockName: "Main Geo Category Content" },
                  },
                  {
                    id: "c157a1cb-bfa9-48c8-85dd-4be5d255a487",
                    type: "geoBoundContent",
                    props: { showOn: "state", source: "category.alternativeIntro", showHeading: false, heading: "", content: "", maxWidth: 1400, blockName: "State Alternative intro" },
                  },
                  {
                    id: "8136b3ed-f360-4f61-b9e5-24b8141f9e26",
                    type: "geoBoundContent",
                    props: { showOn: "state", source: "category.cityContent", showHeading: false, heading: "", content: "", maxWidth: 1400, blockName: "State City Geo Category Alternative Intro" },
                  },
                ],
              },
              {
                id: "bcb17aee-51d0-4e85-a943-caa75cbe6b39",
                span: 4,
                blocks: [
                  {
                    id: "7dda8895-5061-4a07-9787-3e4ed886f469",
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
                  },
                ],
              },
            ],
            gap: 24,
            align: "stretch",
            stackOnMobile: true,
            bgImage: "",
            paddingY: 10,
            width: "boxed",
            fullWidth: true,
          },
        },
      ],
      containerSettings: {
        width: "full",
        maxWidth: 1200,
        minHeight: 0,
        direction: "column",
        justifyContent: "flex-start",
        alignItems: "stretch",
        gapCol: 0,
        gapRow: 0,
        wrap: "nowrap",
        bgPosition: "center center",
        bgSize: "cover",
        bgRepeat: "no-repeat",
        overlayOpacity: 0,
        borderStyle: "none",
        borderWidth: 0,
        borderRadius: 0,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        zindex: 0,
        cssId: "",
        cssClasses: "",
      },
    },
  },
  {
    name: "Legacy Content Flow — Parent, State & City",
    layout: "FULLWIDTH",
    isDefault: false,
    data: {
      blocks: [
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
        },
        {
          id: "geo-legacy-flow-parent-content",
          type: "geoBoundContent",
          props: { showOn: "parent", source: "category.parentContent", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-state-intro",
          type: "geoBoundContent",
          props: { showOn: "state", source: "category.alternativeIntro", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-state-content",
          type: "geoBoundContent",
          props: { showOn: "state", source: "category.stateContent", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-state-box-1",
          type: "geoBoundContent",
          props: { showOn: "state", source: "region.contentBox1", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-state-box-2",
          type: "geoBoundContent",
          props: { showOn: "state", source: "region.contentBox2", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-city-intro",
          type: "geoBoundContent",
          props: { showOn: "city", source: "category.alternativeIntro", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-city-content",
          type: "geoBoundContent",
          props: { showOn: "city", source: "category.cityContent", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-city-box-1",
          type: "geoBoundContent",
          props: { showOn: "city", source: "region.contentBox1", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-city-box-2",
          type: "geoBoundContent",
          props: { showOn: "city", source: "region.contentBox2", showHeading: false, maxWidth: 760 },
        },
        {
          id: "geo-legacy-flow-region-nav",
          type: "geoRegionNav",
          props: { showOn: "parent", heading: "Programs by state", columns: 3, showCount: false },
        },
        {
          id: "geo-legacy-flow-listings",
          type: "geoListings",
          props: { showOn: "all", heading: "Featured programs", limit: 9, columnsDesktop: 3, showImage: true, showDescription: true },
        },
        {
          id: "geo-legacy-flow-faq",
          type: "geoFaq",
          props: { showOn: "all", heading: "Frequently asked questions" },
        },
      ],
      containerSettings: {
        width: "full",
        maxWidth: 1200,
        minHeight: 0,
        direction: "column",
        justifyContent: "flex-start",
        alignItems: "stretch",
        gapCol: 0,
        gapRow: 0,
        wrap: "nowrap",
        bgPosition: "center center",
        bgSize: "cover",
        bgRepeat: "no-repeat",
        overlayOpacity: 0,
        borderStyle: "none",
        borderWidth: 0,
        borderRadius: 0,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        zindex: 0,
        cssId: "",
        cssClasses: "",
      },
    },
  },
];
