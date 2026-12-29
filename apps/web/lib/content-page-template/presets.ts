/**
 * Content Page Template Builder — Built-in Presets
 *
 * Captured from the current Topic and SubTopic template list so every fresh
 * install gets the same fullwidth and sidebar variations. Existing rows are
 * left untouched so admin edits are kept.
 */

export interface ContentPageTemplatePreset {
  name: string;
  kind: "topic" | "subtopic";
  layout: "FULLWIDTH" | "SIDEBAR";
  isDefault: boolean;
  data: {
    blocks: unknown[];
    containerSettings: Record<string, unknown>;
  };
}

const SEO_SIDEBAR_CONTAINER_SETTINGS: Record<string, unknown> = {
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
};

/** Main (8) + right sidebar (4) section. One H1 in the hero, then H2/H3 blocks. */
function seoSidebarSection(prefix: string, mainBlocks: unknown[], sideBlocks: unknown[]): Record<string, unknown> {
  return {
    id: `${prefix}-section`,
    type: "section",
    props: {
      rows: [
        {
          id: `${prefix}-row`,
          type: "row",
          props: {
            columns: [
              { id: `${prefix}-col-main`, span: 8, blocks: mainBlocks },
              { id: `${prefix}-col-side`, span: 4, blocks: sideBlocks },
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
  };
}

/** Hero without body description, so the body shows once in the Overview block. */
function seoHeroBlock(id: string): Record<string, unknown> {
  return {
    id,
    type: "cpHero",
    props: {
      layout: "standard",
      showImage: true,
      showBreadcrumb: true,
      showDescription: false,
      showAuthor: true,
    },
  };
}

function seoSidebarBlock(id: string, widgets: unknown[]): Record<string, unknown> {
  return {
    id,
    type: "cpSidebar",
    props: { width: 320, widgets },
  };
}

const SEO_SUBTOPIC_PRESET: ContentPageTemplatePreset = {
  name: "SubTopic Right Sidebar — SEO Guide",
  kind: "subtopic",
  layout: "SIDEBAR",
  isDefault: false,
  data: {
    blocks: [
      seoSidebarSection(
        "cp-seo-subtopic",
        [
          seoHeroBlock("cp-seo-subtopic-hero"),
          {
            id: "cp-seo-subtopic-content",
            type: "cpContent",
            props: { showHeading: true, heading: "Overview", content: "", maxWidth: 760 },
          },
          {
            id: "cp-seo-subtopic-sections",
            type: "cpSections",
            props: { showHeading: true, heading: "In this section" },
          },
          {
            id: "cp-seo-subtopic-topic-link",
            type: "subtopicTopicLink",
            props: { heading: "Part of", showDescription: false },
          },
        ],
        [
          seoSidebarBlock("cp-seo-subtopic-sidebar", [
            { type: "sections", heading: "On this page" },
            { type: "custom", heading: "About", content: "<p>Hand-reviewed content, updated regularly.</p>" },
          ]),
        ],
      ),
    ],
    containerSettings: SEO_SIDEBAR_CONTAINER_SETTINGS,
  },
};

const SEO_TOPIC_PRESET: ContentPageTemplatePreset = {
  name: "Topic Right Sidebar — SEO Guide",
  kind: "topic",
  layout: "SIDEBAR",
  isDefault: false,
  data: {
    blocks: [
      seoSidebarSection(
        "cp-seo-topic",
        [
          seoHeroBlock("cp-seo-topic-hero"),
          {
            id: "cp-seo-topic-content",
            type: "cpContent",
            props: { showHeading: true, heading: "Overview", content: "", maxWidth: 760 },
          },
          {
            id: "cp-seo-topic-sections",
            type: "cpSections",
            props: { showHeading: true, heading: "In this guide" },
          },
          {
            id: "cp-seo-topic-subtopics",
            type: "topicSubTopics",
            props: {
              heading: "Related SubTopics",
              limit: 50,
              columnsDesktop: 2,
              showDescription: true,
            },
          },
          {
            id: "cp-seo-topic-geo",
            type: "topicGeoWidget",
            props: {
              heading: "Programs by location",
              showDescription: true,
              showCount: true,
              columns: 3,
              showBrowseLink: true,
            },
          },
        ],
        [
          seoSidebarBlock("cp-seo-topic-sidebar", [
            { type: "sections", heading: "On this page" },
            { type: "custom", heading: "About", content: "<p>Hand-reviewed content, updated regularly.</p>" },
          ]),
        ],
      ),
    ],
    containerSettings: SEO_SIDEBAR_CONTAINER_SETTINGS,
  },
};

export const CONTENT_PAGE_TEMPLATE_PRESETS: ContentPageTemplatePreset[] = [
  SEO_SUBTOPIC_PRESET,
  SEO_TOPIC_PRESET,
  {
    name: "SubTopic Fullwidth — Default",
    kind: "subtopic",
    layout: "FULLWIDTH",
    isDefault: true,
    data: {
      blocks: [
        {
          id: "cp-default-fullwidth-section",
          type: "section",
          props: {
            rows: [
              {
                id: "cp-default-fullwidth-section-row",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "cp-default-fullwidth-section-col",
                      span: 12,
                      blocks: [
                        {
                          id: "cp-default-fullwidth-hero",
                          type: "cpHero",
                          props: { layout: "standard", showImage: true, showBreadcrumb: true, showDescription: true, showAuthor: true },
                        },
                        {
                          id: "cp-default-fullwidth-content",
                          type: "cpContent",
                          props: { showHeading: false, heading: "Overview", content: "", maxWidth: 760 },
                        },
                        {
                          id: "cp-default-fullwidth-sections",
                          type: "cpSections",
                          props: { showHeading: true, heading: "In this section" },
                        },
                        {
                          id: "cp-default-topic-link",
                          type: "subtopicTopicLink",
                          props: { heading: "Part of", showDescription: false },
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
    name: "SubTopic Right Sidebar — Default",
    kind: "subtopic",
    layout: "SIDEBAR",
    isDefault: false,
    data: {
      blocks: [
        {
          id: "cp-default-sidebar-section",
          type: "section",
          props: {
            rows: [
              {
                id: "cp-default-sidebar-section-row",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "cp-default-sidebar-col-main",
                      span: 8,
                      blocks: [
                        {
                          id: "cp-default-sidebar-hero",
                          type: "cpHero",
                          props: { layout: "standard", showImage: true, showBreadcrumb: true, showDescription: true, showAuthor: true },
                        },
                        {
                          id: "cp-default-sidebar-content",
                          type: "cpContent",
                          props: { showHeading: false, heading: "Overview", content: "", maxWidth: 760 },
                        },
                        {
                          id: "cp-default-sidebar-sections",
                          type: "cpSections",
                          props: { showHeading: false, heading: "In this section" },
                        },
                        {
                          id: "cp-default-topic-link",
                          type: "subtopicTopicLink",
                          props: { heading: "Part of", showDescription: false },
                        },
                      ],
                    },
                    {
                      id: "cp-default-sidebar-col-side",
                      span: 4,
                      blocks: [
                        {
                          id: "cp-default-sidebar-sidebar",
                          type: "cpSidebar",
                          props: {
                            width: 320,
                            widgets: [
                              { type: "sections", heading: "In this section" },
                              { type: "topic", heading: "Part of" },
                              { type: "custom", heading: "About", content: "<p>Hand-reviewed content, updated regularly.</p>" },
                            ],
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
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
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
    name: "Topic Right Sidebar — Default",
    kind: "topic",
    layout: "SIDEBAR",
    isDefault: false,
    data: {
      blocks: [
        {
          id: "cp-default-sidebar-section",
          type: "section",
          props: {
            rows: [
              {
                id: "cp-default-sidebar-section-row",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "cp-default-sidebar-col-main",
                      span: 8,
                      blocks: [
                        {
                          id: "cp-default-sidebar-hero",
                          type: "cpHero",
                          props: { layout: "standard", showImage: true, showBreadcrumb: true, showDescription: false, showAuthor: true },
                        },
                        {
                          id: "cp-default-sidebar-content",
                          type: "cpContent",
                          props: { showHeading: false, heading: "Overview", content: "", maxWidth: 760 },
                        },
                        {
                          id: "cp-default-sidebar-sections",
                          type: "cpSections",
                          props: { showHeading: true, heading: "More on this topic" },
                        },
                        {
                          id: "cp-default-geo-widget",
                          type: "topicGeoWidget",
                          props: { heading: "Programs by location", showDescription: true, showCount: false, columns: 3, showBrowseLink: true },
                        },
                      ],
                    },
                    {
                      id: "cp-default-sidebar-col-side",
                      span: 4,
                      blocks: [
                        {
                          id: "cp-default-sidebar-sidebar",
                          type: "cpSidebar",
                          props: {
                            width: 320,
                            widgets: [
                              { type: "sections", heading: "On this page" },
                              { type: "subtopics", heading: "Related SubTopics", limit: 5 },
                              { type: "geoStates", heading: "Programs by state", limit: 8 },
                              { type: "custom", heading: "About", content: "<p>Hand-reviewed content, updated regularly.</p>" },
                            ],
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
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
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
    name: "Topic Fullwidth — Default",
    kind: "topic",
    layout: "FULLWIDTH",
    isDefault: true,
    data: {
      blocks: [
        {
          id: "cp-default-fullwidth-section",
          type: "section",
          props: {
            rows: [
              {
                id: "cp-default-fullwidth-section-row",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "cp-default-fullwidth-section-col",
                      span: 12,
                      blocks: [
                        {
                          id: "cp-default-fullwidth-hero",
                          type: "cpHero",
                          props: { layout: "standard", showImage: true, showBreadcrumb: false, showDescription: true, showAuthor: false },
                        },
                        {
                          id: "cp-default-fullwidth-content",
                          type: "cpContent",
                          props: {
                            showHeading: false,
                            heading: "Overview",
                            content: "",
                            maxWidth: 760,
                            padding: { top: 0, right: 20, bottom: 0, left: 20 },
                          },
                        },
                        {
                          id: "cp-default-fullwidth-sections",
                          type: "cpSections",
                          props: {
                            showHeading: true,
                            heading: "More on this topic",
                            padding: { top: 0, right: 20, bottom: 0, left: 20 },
                          },
                        },
                        {
                          id: "cp-default-geo-widget",
                          type: "topicGeoWidget",
                          props: { heading: "Programs by location", showDescription: true, showCount: false, columns: 3, showBrowseLink: true, emptyMessage: "Test" },
                        },
                        {
                          id: "cp-default-subtopics",
                          type: "topicSubTopics",
                          props: {
                            heading: "Related SubTopics",
                            limit: 9,
                            columnsDesktop: 3,
                            showDescription: true,
                            padding: { top: 0, right: 20, bottom: 0, left: 20 },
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
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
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
];
