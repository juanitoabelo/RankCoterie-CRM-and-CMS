/**
 * Product Template Builder — Built-in Presets
 *
 * Captured from the current product template list so every fresh install gets
 * the same single-product template. Rows are inserted only when a template
 * with the same name and type does not exist yet, so admin edits are kept.
 */

export interface ProductTemplatePreset {
  name: string;
  type: "single";
  isDefault: boolean;
  data: {
    blocks: unknown[];
    containerSettings: Record<string, unknown>;
  };
}

export const PRODUCT_TEMPLATE_PRESETS: ProductTemplatePreset[] = [
  {
    name: "Main Single Product Template",
    type: "single",
    isDefault: false,
    data: {
      blocks: [
        {
          id: "05c5f4b8-afb4-4870-bc1b-222b93d8fcf4",
          type: "section",
          props: {
            rows: [],
            bgImage: "",
            paddingTop: 10,
            paddingBottom: 10,
          },
        },
        {
          id: "c3aa9de1-51b5-4cab-8cfb-6c6ee1c12b06",
          type: "row",
          props: {
            columns: [
              {
                id: "54657bec-4d1d-4bfa-a2e0-af854ed97c25",
                span: 8,
                blocks: [
                  {
                    id: "04c0e431-43ef-4844-a703-9513945e5c20",
                    type: "productGallery",
                    props: {
                      padding: 0,
                      aspect: "1:1",
                      elementStyles: {
                        container: {
                          mobile: { marginTop: 0, marginBottom: 0 },
                        },
                      },
                      hideOnDesktop: false,
                      hideOnTablet: false,
                      hideOnMobile: false,
                      showThumbnails: true,
                      showCounter: false,
                    },
                  },
                  {
                    id: "27d62d76-0666-4753-bf57-f5c98f22aecd",
                    type: "productGrid",
                    props: {
                      heading: "Products",
                      columnsDesktop: 3,
                      columnsTablet: 2,
                      columnsMobile: 1,
                      productsPerPage: 3,
                      categoryId: "",
                      layout: "grid",
                      showCategoryFilter: false,
                      showExcerpt: true,
                      excerptLength: 150,
                      showFeaturedImage: true,
                      showPrice: true,
                      showRating: true,
                      showAddToCart: true,
                      showQuickAddToCart: true,
                      addToCartLabel: "Add to cart",
                      quickAddToCartLabel: "Add to cart",
                      showWishlist: true,
                      showCategory: true,
                      showPagination: true,
                      orderBy: "date",
                      sortOrder: "desc",
                      cardAnimation: "fadeUp",
                      hoverEffect: "lift",
                      filterCategories: [],
                      filterAttributes: {},
                      minPrice: 0,
                      maxPrice: 0,
                      inStockOnly: false,
                      showSearch: true,
                      searchPlaceholder: "Search products...",
                      showCount: true,
                      showSort: true,
                      showBadges: true,
                      showTitle: true,
                      cardStyle: "shadow",
                      imageAspect: "16:9",
                    },
                  },
                ],
              },
              {
                id: "56beb911-5b66-4cde-b265-bdecaade70d0",
                span: 4,
                blocks: [
                  {
                    id: "block_mxv9rcr3_x18tdw",
                    type: "productBadges",
                    props: { showSale: true, showStock: true, showType: true },
                  },
                  {
                    id: "40f85ede-1b50-4ae4-8721-5e81e7f909e8",
                    type: "productTitle",
                    props: {
                      level: 2,
                      padding: 16,
                      showSku: false,
                      bindings: { text: "name" },
                      elementStyles: {
                        title: {
                          mobile: { marginTop: 0, fontSize: 20 },
                        },
                      },
                    },
                  },
                  {
                    id: "a27a8554-3cf0-42f8-8741-b664ad0ef30f",
                    type: "productShortDescription",
                    props: {},
                  },
                  {
                    id: "block_mxwm16gq_xlvnf1",
                    type: "productVariantSelector",
                    props: { heading: "Options", showSwatches: true },
                  },
                  {
                    id: "6e96fe8a-39e2-4eca-85d8-fc9d58c57b93",
                    type: "productSku",
                    props: {},
                  },
                  {
                    id: "809c9433-54b2-40ab-80a5-6be5a8d5ace3",
                    type: "productSpecifications",
                    props: {},
                  },
                  {
                    id: "5ddc0b07-35da-42ca-a8d1-55c4448861a0",
                    type: "productPrice",
                    props: {},
                  },
                  {
                    id: "4577cebf-efcc-4a88-bf71-be143406835f",
                    type: "productPurchase",
                    props: {},
                  },
                ],
              },
            ],
            gap: 24,
            align: "stretch",
            stackOnMobile: true,
            bgImage: "",
            paddingY: 10,
            fullWidth: false,
          },
        },
        {
          id: "ddad4782-d00c-4ebd-95fd-7cd300832b70",
          type: "row",
          props: {
            columns: [
              {
                id: "d2c5c02b-20f7-4b7f-b254-5701e1a06ea6",
                span: 8,
                blocks: [
                  {
                    id: "08f283e7-556c-4c5e-99cc-8de9f71bb600",
                    type: "productTabs",
                    props: {
                      tabs: [
                        { id: "1da732fe-4046-46b2-b103-5c50f307c1ba", label: "Description", binding: "description", content: "" },
                        { id: "b893a3a7-cf6a-42db-a1c1-c4b3798bc48f", label: "Skills", content: "", binding: "averageRating" },
                        { id: "42b9cbd2-3d1c-4801-95cf-8b9858dfd71b", label: "Main image", content: "" },
                      ],
                    },
                  },
                ],
              },
              {
                id: "1f75e749-3653-4c90-8847-e0ffab3ae7eb",
                span: 4,
                blocks: [],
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
];
