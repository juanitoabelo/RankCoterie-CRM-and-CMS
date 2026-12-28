/**
 * Blog Template Builder — Built-in Presets
 *
 * Captured from the current blog template list so every fresh install gets the
 * same listing and single-article templates. Rows are inserted only when a
 * template with the same name and type does not exist yet, so admin edits are
 * never overwritten.
 */

export interface BlogTemplatePreset {
  name: string;
  type: "listing" | "single";
  isDefault: boolean;
  data: {
    blocks: unknown[];
    containerSettings: Record<string, unknown>;
  };
}

export const BLOG_TEMPLATE_PRESETS: BlogTemplatePreset[] = [
  {
    name: "Blog Template",
    type: "listing",
    isDefault: false,
    data: {
      blocks: [
        {
          id: "38683283-e567-43d9-ba88-8dd50c9dfc27",
          type: "section",
          props: {
            rows: [
              {
                id: "e21c9f36-8ea6-40ff-a862-766d949d3496",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "05a36aae-052d-470d-84c6-94bebd04c57a",
                      span: 12,
                      blocks: [
                        {
                          id: "51d4ce97-5e2f-44b1-9e19-1f258faf05f2",
                          type: "hero",
                          props: { heading: "Welcome", subheading: "Your subheading goes here", bgColor: "#18181b", textColor: "#ffffff" },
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
            width: "full",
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
    name: "Global Sigle Post Template",
    type: "single",
    isDefault: false,
    data: {
      blocks: [
        {
          id: "dab5c9fe-bd51-4c1a-979b-75e7b91ccf9c",
          type: "section",
          props: {
            rows: [
              {
                id: "30fdcffa-866c-4a43-bf2e-7dabc5f81376",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "c7a69e80-83b2-47e8-a6b5-32fbdf6006ba",
                      span: 6,
                      blocks: [
                        {
                          id: "157a80a1-b328-4a5e-a2b7-f5dafb0c17d8",
                          type: "image",
                          props: {
                            src: "",
                            alt: "",
                            caption: "",
                            width: "full",
                            bindings: { src: "featuredImage" },
                          },
                        },
                        {
                          id: "995a602d-c140-4191-a338-ff49bb70aeca",
                          type: "heading",
                          props: { text: "Section heading", level: 2, align: "left" },
                        },
                      ],
                    },
                    {
                      id: "d3adae73-16b0-4bc3-a93c-28d66c363cf1",
                      span: 6,
                      blocks: [
                        {
                          id: "f272c046-2314-4df3-9bfc-8e1efb008cd5",
                          type: "text",
                          props: { content: "<p>Write your content here...</p>", align: "left" },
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
            bgColor: "#cccccc",
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
            height: "minHeight",
            minHeight: 700,
            bindings: { bgImage: "featuredImage" },
          },
        },
        {
          id: "00ae83f0-0b4a-4228-9e15-fda9fd8dcb9f",
          type: "section",
          props: {
            rows: [
              {
                id: "5cfc1d95-9906-4c41-ac21-0a657931250c",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "bcb39b1d-856b-43fd-a531-f5800a9ca7f7",
                      span: 6,
                      blocks: [
                        {
                          id: "6f819b8d-911f-47aa-9143-2daa08361b12",
                          type: "text",
                          props: {
                            content: "<p>Write your content here...</p>",
                            align: "left",
                            bindings: { content: "body" },
                          },
                        },
                      ],
                    },
                    {
                      id: "93ff1f61-cbb2-4d3a-928f-43741a7d3f8f",
                      span: 6,
                      blocks: [],
                    },
                  ],
                  gap: 24,
                  align: "stretch",
                  stackOnMobile: true,
                  bgColor: "green",
                  bgImage: "",
                  paddingY: 10,
                  width: "full",
                  fullWidth: true,
                },
              },
            ],
            width: "full",
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
          },
        },
        {
          id: "8cf11f41-84e8-4fe5-bed3-d57d59e58225",
          type: "button",
          props: {
            text: "Learn more",
            url: "#",
            align: "left",
            variant: "solid",
            bindings: { url: "articleUrl" },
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
    name: "Abelo Creative Blog Listing",
    type: "listing",
    isDefault: true,
    data: {
      blocks: [
        {
          id: "sec-4",
          type: "section",
          props: {
            rows: [
              {
                id: "row-3",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "col-2",
                      span: 12,
                      blocks: [
                        {
                          id: "heading-0",
                          type: "heading",
                          props: { text: "Blog", level: 1, align: "center" },
                        },
                        {
                          id: "text-1",
                          type: "text",
                          props: { content: "<p style=\"text-align:center;font-size:18px;line-height:1.7;max-width:44rem;margin:18px auto 0\">News, guides and ideas from the Abelo Creative team.</p>", align: "center", textColor: "#E4EAF2" },
                        },
                      ],
                    },
                  ],
                  gap: 32,
                  align: "stretch",
                  stackOnMobile: true,
                  paddingY: 0,
                  width: "full",
                  fullWidth: true,
                },
              },
            ],
            width: "boxed",
            maxWidth: 1200,
            padding: { left: 24, right: 24 },
            paddingTop: 120,
            paddingBottom: 120,
            bgType: "image",
            bgImage: "/api/assets/siteimg-insight-1/",
            overlayBgType: "color",
            overlayColor: "#0B2A4A",
            overlayOpacity: 74,
            textColor: "#ffffff",
            headingColor: "#ffffff",
          },
        },
        {
          id: "sec-a",
          type: "section",
          props: {
            rows: [
              {
                id: "row-9",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "col-6",
                      span: 8,
                      blocks: [
                        {
                          id: "blogGrid-5",
                          type: "blogPostGrid",
                          props: { heading: "", layout: "grid", columns: 2, columnsDesktop: 2, columnsTablet: 2, columnsMobile: 1, postsPerPage: 9, showExcerpt: true, excerptLength: 150, showFeaturedImage: true, showAuthor: true, showDate: true, showCategory: true, showPagination: true, orderBy: "date", cardStyle: "shadow", imageAspect: "16:9" },
                        },
                      ],
                    },
                    {
                      id: "col-8",
                      span: 4,
                      blocks: [
                        {
                          id: "blogSidebar-7",
                          type: "blogSidebar",
                          props: {
                            widgets: [
                              { type: "search", heading: "Search" },
                              { type: "categories", heading: "Categories", limit: 10 },
                              { type: "recentPosts", heading: "Recent Posts", limit: 5 },
                            ],
                            width: 300,
                            position: "right",
                          },
                        },
                      ],
                    },
                  ],
                  gap: 32,
                  align: "stretch",
                  stackOnMobile: true,
                  paddingY: 0,
                  width: "full",
                  fullWidth: true,
                },
              },
            ],
            width: "boxed",
            maxWidth: 1200,
            padding: { left: 24, right: 24 },
            paddingTop: 48,
            paddingBottom: 56,
          },
        },
      ],
      containerSettings: {},
    },
  },
  {
    name: "Abelo Creative Single Post",
    type: "single",
    isDefault: true,
    data: {
      blocks: [
        {
          id: "sec-h",
          type: "section",
          props: {
            rows: [
              {
                id: "row-g",
                type: "row",
                props: {
                  columns: [
                    {
                      id: "col-d",
                      span: 8,
                      blocks: [
                        {
                          id: "articleHero-b",
                          type: "articleHero",
                          props: { layout: "standard", showBreadcrumb: true, showCategory: true, showAuthor: true, showDate: true },
                        },
                        {
                          id: "articleContent-c",
                          type: "articleContent",
                          props: { showTitle: false, showMeta: false, showAuthor: true, showDate: true, showCategory: true, showFeaturedImage: true, showSocialShare: true, showNavigation: true, maxWidth: 1200 },
                        },
                      ],
                    },
                    {
                      id: "col-f",
                      span: 4,
                      blocks: [
                        {
                          id: "blogSidebar-e",
                          type: "blogSidebar",
                          props: {
                            widgets: [
                              { type: "search", heading: "Search" },
                              { type: "recentPosts", heading: "Recent Posts", limit: 5 },
                              { type: "tagCloud", heading: "Tags" },
                            ],
                            width: 300,
                            position: "right",
                          },
                        },
                      ],
                    },
                  ],
                  gap: 32,
                  align: "stretch",
                  stackOnMobile: true,
                  paddingY: 0,
                  width: "full",
                  fullWidth: true,
                },
              },
            ],
            width: "boxed",
            maxWidth: 1200,
            padding: { left: 24, right: 24 },
            paddingTop: 48,
            paddingBottom: 56,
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
    name: "Real Estate Single Page Template",
    type: "single",
    isDefault: false,
    data: {
      blocks: [
        {
          id: "fd351142-f67f-4bb6-b747-9f5cccd0ea4c",
          type: "row",
          props: {
            columns: [
              {
                id: "870d9ed4-8a32-4ed6-9bab-2ca535fd277e",
                span: 8,
                blocks: [
                  {
                    id: "7342155f-3ba2-483b-8220-ee818c05b207",
                    type: "articleContent",
                    props: { showTitle: true, showMeta: true, showAuthor: true, showDate: true, showCategory: true, showFeaturedImage: true, showSocialShare: true, showNavigation: true, maxWidth: 720 },
                  },
                  {
                    id: "a0dda80a-42dd-4b27-9ddd-6e9ec34fbd8d",
                    type: "hero",
                    props: {
                      heading: "Welcome",
                      subheading: "Your subheading goes here",
                      bgColor: "#18181b",
                      textColor: "#ffffff",
                      bindings: { heading: "title", bgImage: "featuredImage" },
                    },
                  },
                ],
              },
              {
                id: "ccc60fe2-e3ce-469b-b531-872eef3bd3ac",
                span: 4,
                blocks: [
                  {
                    id: "ceb884df-556a-475f-b75c-9985d5ea853c",
                    type: "blogSidebar",
                    props: {
                      widgets: [
                        { type: "search", heading: "Search" },
                        { type: "categories", heading: "Categories", limit: 10 },
                        { type: "recentPosts", heading: "Recent Posts", limit: 5 },
                      ],
                      width: 300,
                      position: "right",
                    },
                  },
                  {
                    id: "4913b108-8efd-4742-b095-a0029edbbc72",
                    type: "heading",
                    props: {
                      text: "Section heading",
                      level: 2,
                      align: "left",
                      bindings: { text: "title" },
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
