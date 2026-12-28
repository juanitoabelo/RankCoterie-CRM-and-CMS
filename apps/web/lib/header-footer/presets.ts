/**
 * Header / Footer Builder — Starter Presets
 *
 * Ships ready-made, mobile-responsive templates (8 headers + 8 footers) that
 * admins can drop in from the builder's starter gallery or seed straight into
 * the database (see `packages/db/prisma/seed-header-footers.mts`). The set
 * includes the original ten starter designs plus presets captured from the live
 * custom templates (Primary header, Global Footer, Neon variants and the Abelo
 * Creative header/footer).
 *
 * Every template uses the Abelo Creative mark as its default logo. A few headers
 * opt into a pinned ("sticky") top position.
 *
 * IMPORTANT: this module is intentionally dependency-free at runtime. It only
 * uses `import type`, so it can be loaded directly by the Node seed script via
 * type stripping (no bundler). Do not add runtime imports here.
 */
import type { HeaderFooterBlock, ContainerSettings } from "./types";

export const DEFAULT_LOGO_SRC = "/abelo-creative-logo.png";
export const DEFAULT_LOGO_ALT = "Abelo Creative";

/* ── Container defaults ─────────────────────────────────────────────────── */

const BASE_CONTAINER: ContainerSettings = {
  width: "boxed",
  maxWidth: 1200,
  minHeight: 0,
  direction: "column",
  justifyContent: "flex-start",
  alignItems: "stretch",
  gapCol: 20,
  gapRow: 0,
  wrap: "nowrap",
  borderStyle: "none",
  borderWidth: 0,
  borderRadius: 0,
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  // Horizontal gutter keeps content off the screen edges on mobile; negligible
  // inset on desktop (content is centred within a 1200px box).
  padding: { top: 0, right: 20, bottom: 0, left: 20 },
  zindex: 0,
  cssId: "",
  cssClasses: "",
};

function container(overrides: Partial<ContainerSettings> = {}): ContainerSettings {
  return { ...BASE_CONTAINER, ...overrides };
}

/* ── Block builders ─────────────────────────────────────────────────────── */

function block(type: string, id: string, props: Record<string, unknown>): HeaderFooterBlock {
  return { id, type, props } as unknown as HeaderFooterBlock;
}

function logo(id: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("logo", id, {
    src: DEFAULT_LOGO_SRC,
    alt: DEFAULT_LOGO_ALT,
    linkTo: "/",
    imageWidth: 72,
    imageMaxWidth: 96,
    alignment: "left",
    ...overrides,
  });
}

function menu(id: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("menu", id, {
    menuId: "header",
    orientation: "horizontal",
    style: "links",
    align: "right",
    gap: 28,
    spaceBetween: 28,
    pointer: "underline",
    pointerWidth: 2,
    pointerColor: "#D4A853",
    animation: "fade",
    hPadding: 10,
    vPadding: 8,
    fontSize: 15,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    mobileBreakpoint: 1024,
    mobileMenuStyle: "slide",
    toggleButton: "hamburger",
    toggleAlign: "right",
    toggleSize: 26,
    dropdownBgColor: "#0b1120",
    dropdownTextColor: "#e5e7eb",
    activeColor: "#D4A853",
    ...overrides,
  });
}

function heading(id: string, text: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("heading", id, { text, level: 4, align: "left", ...overrides });
}

function text(id: string, content: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("text", id, { content, align: "left", ...overrides });
}

function button(id: string, textValue: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("button", id, {
    text: textValue,
    url: "#",
    align: "left",
    variant: "solid",
    ...overrides,
  });
}

function search(id: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("search", id, {
    placeholder: "Search the studio…",
    style: "minimal",
    width: 260,
    borderRadius: 999,
    ...overrides,
  });
}

function socialIcons(id: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("socialIcons", id, {
    icons: [
      { platform: "instagram", url: "#", label: "Instagram" },
      { platform: "twitter", url: "#", label: "X" },
      { platform: "linkedin", url: "#", label: "LinkedIn" },
      { platform: "youtube", url: "#", label: "YouTube" },
    ],
    style: "minimal",
    size: "md",
    color: "#9ca3af",
    hoverColor: "#ffffff",
    gap: 16,
    ...overrides,
  });
}

function contactInfo(id: string, overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("contactInfo", id, {
    showPhone: true,
    showEmail: true,
    showAddress: false,
    showHours: false,
    phone: "+1 (555) 010-2030",
    email: "hello@abelocreative.com",
    address: "Remote-first · Worldwide",
    hours: "",
    separator: "newline",
    iconStyle: "none",
    ...overrides,
  });
}

function linkList(id: string, items: string[], overrides: Record<string, unknown> = {}): HeaderFooterBlock {
  return block("iconList", id, {
    layout: "list",
    applyLinkOn: "full_width",
    spaceBetween: 10,
    iconGap: 8,
    align: "left",
    items: items.map((label) => ({ text: label, icon: "", link: "#" })),
    ...overrides,
  });
}

function col(id: string, span: number, blocks: HeaderFooterBlock[], overrides: Record<string, unknown> = {}) {
  return { id, span, blocks, ...overrides };
}

function row(id: string, columns: unknown[], overrides: Record<string, unknown> = {}) {
  return block("row", id, {
    columns,
    gap: 24,
    gapRow: 16,
    align: "center",
    stackOnMobile: true,
    width: "full",
    fullWidth: true,
    ...overrides,
  });
}

/* ── Preset shape ───────────────────────────────────────────────────────── */

export interface HeaderFooterPreset {
  id: string;
  name: string;
  description: string;
  /** Short marketing tag shown on the starter card. */
  badge?: string;
  type: "HEADER" | "FOOTER";
  containerSettings: ContainerSettings;
  blocks: HeaderFooterBlock[];
}

/* ── HEADERS ────────────────────────────────────────────────────────────── */

const HEADER_PRESETS: HeaderFooterPreset[] = [
  {
    id: "preset-header-classic",
    name: "Classic Sticky Bar",
    description: "Logo left, underlined navigation right, with a compact action button. Pinned to the top.",
    badge: "Sticky",
    type: "HEADER",
    containerSettings: container({
      bgColor: "#ffffff",
      borderStyle: "solid",
      borderWidth: 1,
      borderColor: "#e4e4e7",
      sticky: "top",
      cssId: "site-header",
    }),
    blocks: [
      row(
        "h-classic-row",
        [
          col("h-classic-logo", 3, [logo("h-classic-logo-img", { imageWidth: 76 })], { spanSm: 8 }),
          col("h-classic-nav", 6, [
            menu("h-classic-menu", { align: "center", textColor: "#3f3f46", hoverColor: "#111827", pointerColor: "#D4A853", activeColor: "#D4A853" }),
          ], { alignItems: "center", spanSm: 4 }),
          col("h-classic-cta", 3, [
            button("h-classic-btn", "Book a call", { align: "right", variant: "outline", hideOnMobile: true }),
          ], { alignItems: "flex-end", spanSm: 12 }),
        ],
        { paddingY: 12, bgColor: "#ffffff", stackOnMobile: false },
      ),
    ],
  },
  {
    id: "preset-header-centered",
    name: "Centered Wordmark",
    description: "Navigation flanking a centered logo — balanced and editorial. Pinned to the top.",
    badge: "Sticky",
    type: "HEADER",
    containerSettings: container({
      bgColor: "#ffffff",
      borderStyle: "solid",
      borderWidth: 1,
      borderColor: "#e4e4e7",
      sticky: "top",
      cssId: "site-header",
    }),
    blocks: [
      row(
        "h-centered-row",
        [
          col("h-centered-nav", 5, [
            menu("h-centered-menu", { align: "left", textColor: "#3f3f46", pointerColor: "#D4A853" }),
          ], { alignItems: "center", spanSm: 4 }),
          col("h-centered-logo", 2, [
            logo("h-centered-logo-img", { alignment: "center", imageWidth: 84 }),
          ], { alignItems: "center", spanSm: 8 }),
          col("h-centered-cta", 5, [
            button("h-centered-btn", "Start a project", { align: "right", hideOnMobile: true }),
          ], { alignItems: "flex-end", spanSm: 12 }),
        ],
        { paddingY: 14, bgColor: "#ffffff", stackOnMobile: false },
      ),
    ],
  },
  {
    id: "preset-header-glass",
    name: "Glass Overlay",
    description: "Dark translucent bar that floats over hero imagery. Logo plus navigation and search.",
    badge: "Overlay",
    type: "HEADER",
    containerSettings: container({
      bgType: "gradient",
      bgGradientStart: "#0b1120",
      bgGradientEnd: "#1e293b",
      bgGradientAngle: 120,
      textColor: "#e5e7eb",
      cssId: "site-header",
    }),
    blocks: [
      row(
        "h-glass-row",
        [
          col("h-glass-logo", 3, [logo("h-glass-logo-img", { imageWidth: 72 })], { spanSm: 8 }),
          col("h-glass-nav", 5, [
            menu("h-glass-menu", { align: "center", textColor: "#e5e7eb", hoverColor: "#ffffff", pointerColor: "#22d3ee", activeColor: "#22d3ee" }),
          ], { alignItems: "center", spanSm: 4 }),
          col("h-glass-search", 4, [
            search("h-glass-search-bar", { style: "minimal", width: 220, textColor: "#e5e7eb", borderColor: "#334155", hideOnMobile: true }),
          ], { alignItems: "flex-end", spanSm: 12 }),
        ],
        { paddingY: 14, bgColor: undefined, stackOnMobile: false },
      ),
    ],
  },
  {
    id: "preset-header-search",
    name: "Search Forward",
    description: "Prominent search with a hamburger menu — ideal for directories. Pinned to the top.",
    badge: "Sticky",
    type: "HEADER",
    containerSettings: container({
      bgColor: "#0b1120",
      textColor: "#f8fafc",
      sticky: "top",
      cssId: "site-header",
    }),
    blocks: [
      row(
        "h-search-row",
        [
          col("h-search-logo", 3, [logo("h-search-logo-img", { imageWidth: 68 })], { spanSm: 8 }),
          col("h-search-menu", 3, [
            menu("h-search-menu-nav", {
              align: "right",
              style: "hamburger",
              mobileMenuStyle: "slide",
              textColor: "#e2e8f0",
              pointerColor: "#22d3ee",
              activeColor: "#22d3ee",
            }),
          ], { alignItems: "flex-end", spanSm: 4 }),
          col("h-search-bar", 6, [
            search("h-search-bar-input", { style: "minimal", width: 320, textColor: "#e2e8f0", borderColor: "#334155", hideOnMobile: true }),
          ], { alignItems: "center", spanSm: 12 }),
        ],
        { paddingY: 14, bgColor: undefined, stackOnMobile: false },
      ),
    ],
  },
  {
    id: "preset-header-neon",
    name: "Neon Split",
    description: "High-contrast gradient rail with a gold accent CTA. Pinned to the top.",
    badge: "Sticky",
    type: "HEADER",
    containerSettings: container({
      bgType: "gradient",
      bgGradientStart: "#111827",
      bgGradientEnd: "#312e81",
      bgGradientAngle: 90,
      textColor: "#f8fafc",
      sticky: "top",
      cssId: "site-header",
    }),
    blocks: [
      row(
        "h-neon-row",
        [
          col("h-neon-logo", 4, [logo("h-neon-logo-img", { imageWidth: 74 })], { spanSm: 8 }),
          col("h-neon-nav", 5, [
            menu("h-neon-menu", { align: "center", textColor: "#e5e7eb", hoverColor: "#ffffff", pointerColor: "#D4A853", activeColor: "#D4A853" }),
          ], { alignItems: "center", spanSm: 4 }),
          col("h-neon-cta", 3, [
            button("h-neon-btn", "Get started", { align: "right", hideOnMobile: true }),
          ], { alignItems: "flex-end", spanSm: 12 }),
        ],
        { paddingY: 14, bgColor: undefined, stackOnMobile: false },
      ),
    ],
  },

  {
    id: "preset-header-primary",
    name: "Header Template - Primary",
    description:
      "Full-width soft-grey header with a circular logo left and right-aligned navigation.",
    badge: "Classic",
    type: "HEADER",
    containerSettings: {
      wrap: "nowrap",
      cssId: "",
      width: "full",
      bgSize: "cover",
      gapCol: 20,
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
        id: "d0aac684-83c3-42c8-b8e3-1d26cf58c140",
        type: "section",
        props: {
          rows: [
            {
              id: "877d6c0b-32a8-4a62-bbc6-25340ca76a5b",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "full",
                bgImage: "",
                columns: [
                  {
                    id: "a729401e-58d2-4ca0-ba76-7dba2de3e38e",
                    span: 12,
                    blocks: [
                      {
                        id: "a556e298-8edf-4f0d-a36e-7be3044a91cf",
                        type: "row",
                        props: {
                          gap: 24,
                          align: "stretch",
                          width: "full",
                          bgImage: "",
                          columns: [
                            {
                              id: "56e90cc8-d2b6-496c-b097-91ad5ebbf462",
                              span: 3,
                              blocks: [
                                {
                                  id: "c8e97b2c-3fbf-455d-8f8b-e2c519e9e3b7",
                                  type: "logo",
                                  props: {
                                    alt: "Abelo Creative",
                                    src: "/abelo-creative-logo.png",
                                    width: 150,
                                    height: 50,
                                    linkTo: "/",
                                    imageMaxWidth: { unit: "px", value: 75 },
                                    borderRadiusTop: 100,
                                    borderRadiusLeft: 100,
                                    borderRadiusRight: 100,
                                    borderRadiusBottom: 100,
                                  },
                                },
                              ],
                              spanSm: 12,
                            },
                            {
                              id: "eb235c2a-b6fb-4fa2-84e9-e2463679a6c2",
                              span: 9,
                              blocks: [
                                {
                                  id: "4278c91b-71c6-47d3-8013-3e482cdcd3f3",
                                  type: "menu",
                                  props: { gap: 24, align: "right", style: "links", menuId: "", menuName: "Header Menu", orientation: "horizontal", mobileMenuStyle: "hamburger" },
                                },
                              ],
                              spanSm: 12,
                            },
                          ],
                          paddingY: 10,
                          fullWidth: true,
                          hideOnDesktop: false,
                          stackOnMobile: true,
                          verticalAlign: "middle",
                          scrollingEffects: false,
                        },
                      },
                    ],
                    spanSm: 12,
                  },
                ],
                paddingY: 10,
                fullWidth: true,
                stackOnMobile: true,
              },
            },
          ],
          width: "full",
          bgColor: "#ccc",
          bgImage: "",
          padding: { top: 10, left: 10, right: 10, bottom: 10 },
          paddingTop: 10,
          paddingBottom: 10,
        },
      },
    ] as unknown as HeaderFooterBlock[],
  },

  {
    id: "preset-header-neon-split-2",
    name: "Neon Split (2)",
    description:
      "Neon Split variant with full container defaults and the same sticky gradient rail.",
    badge: "Sticky",
    type: "HEADER",
    containerSettings: {
      width: "boxed",
      maxWidth: 1200,
      minHeight: 0,
      direction: "column",
      justifyContent: "flex-start",
      alignItems: "stretch",
      gapCol: 20,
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
      padding: { top: 0, right: 20, bottom: 0, left: 20 },
      zindex: 0,
      cssId: "site-header",
      cssClasses: "",
      bgType: "gradient",
      bgGradientStart: "#111827",
      bgGradientEnd: "#312e81",
      bgGradientAngle: 90,
      textColor: "#f8fafc",
      sticky: "top",
    },
    blocks: [
      {
        id: "h-neon2-row",
        type: "row",
        props: {
          columns: [
            {
              id: "h-neon2-logo",
              span: 4,
              blocks: [
                {
                  id: "h-neon2-logo-img",
                  type: "logo",
                  props: { src: "/abelo-creative-logo.png", alt: "Abelo Creative", linkTo: "/", imageWidth: 74, imageMaxWidth: 96, alignment: "left" },
                },
              ],
              spanSm: 8,
            },
            {
              id: "h-neon2-nav",
              span: 5,
              blocks: [
                {
                  id: "h-neon2-menu",
                  type: "menu",
                  props: { menuId: "header", orientation: "horizontal", style: "links", align: "center", gap: 28, spaceBetween: 28, pointer: "underline", pointerWidth: 2, pointerColor: "#D4A853", animation: "fade", hPadding: 10, vPadding: 8, fontSize: 15, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5, mobileBreakpoint: 1024, mobileMenuStyle: "slide", toggleButton: "hamburger", toggleAlign: "right", toggleSize: 26, dropdownBgColor: "#0b1120", dropdownTextColor: "#e5e7eb", activeColor: "#D4A853", textColor: "#e5e7eb", hoverColor: "#ffffff" },
                },
              ],
              alignItems: "center",
              spanSm: 4,
            },
            {
              id: "h-neon2-cta",
              span: 3,
              blocks: [
                {
                  id: "h-neon2-btn",
                  type: "button",
                  props: { text: "Get started", url: "#", align: "right", variant: "solid", hideOnMobile: true },
                },
              ],
              alignItems: "flex-end",
              spanSm: 12,
            },
          ],
          gap: 24,
          gapRow: 16,
          align: "center",
          stackOnMobile: false,
          width: "full",
          fullWidth: true,
          paddingY: 14,
        },
      },
    ] as unknown as HeaderFooterBlock[],
  },

  {
    id: "preset-header-abelo",
    name: "Abelo Creative Header",
    description:
      "Two-tier agency header: storefront utilities above a white logo, navigation and CTA bar.",
    badge: "Sticky",
    type: "HEADER",
    containerSettings: {
      width: "full",
      maxWidth: 1200,
      minHeight: 0,
      direction: "column",
      justifyContent: "flex-start",
      alignItems: "stretch",
      gapCol: 20,
      gapRow: 0,
      wrap: "nowrap",
      bgColor: "#ffffff",
      bgPosition: "center center",
      bgSize: "cover",
      bgRepeat: "no-repeat",
      overlayOpacity: 0,
      borderStyle: "solid",
      borderWidth: 1,
      borderColor: "#E7EBF0",
      borderRadius: 0,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 0, right: 24, bottom: 0, left: 24 },
      zindex: 50,
      cssId: "",
      cssClasses: "",
      sticky: "top",
      scrollingEffects: false,
    },
    blocks: [
      {
        id: "59e77809-5552-4b50-a0a4-11bae1d18734",
        type: "row",
        props: {
          columns: [
            {
              id: "76205098-17e4-41bf-aee4-a668611cf31d",
              span: 12,
              blocks: [
                {
                  id: "06277f47-760e-4184-ac7e-cedfb9db4bc0",
                  type: "storefrontUtilities",
                  props: {
                    showCart: true,
                    showWishlist: true,
                    showOrders: true,
                    showSearch: true,
                    cartLabel: "Cart",
                    wishlistLabel: "Wishlist",
                    ordersLabel: "Track order",
                    searchLabel: "Search",
                    showLabels: false,
                    showBadges: true,
                    showZeroCount: true,
                    layout: "horizontal",
                    align: "end",
                    gap: 0,
                    style: {},
                  },
                },
              ],
              spanSm: 12,
            },
          ],
          gap: 24,
          align: "stretch",
          stackOnMobile: true,
          bgImage: "",
          paddingY: 10,
          width: "boxed",
          fullWidth: false,
          padding: { top: 10, right: 0, bottom: 0, left: 0 },
        },
      },
      {
        id: "sec-p",
        type: "section",
        props: {
          rows: [
            {
              id: "row-o",
              type: "row",
              props: {
                columns: [
                  {
                    id: "col-j",
                    span: 2,
                    blocks: [
                      {
                        id: "logo-i",
                        type: "logo",
                        props: { src: "/abelo-creative-logo.png", alt: "Abelo Creative", linkTo: "/", imageWidth: 88, imageHeight: 70 },
                      },
                    ],
                    spanSm: 9,
                  },
                  {
                    id: "col-l",
                    span: 8,
                    blocks: [
                      {
                        id: "menu-k",
                        type: "menu",
                        props: { menuId: "", orientation: "horizontal", style: "links", align: "center", gap: 8, textColor: "#11467B", hoverColor: "#F3361F", activeColor: "#F3361F", fontSize: 14, mobileMenuStyle: "dropdown", pointer: "none", pointerWidth: 2, pointerColor: "#F3361F", animation: "fade", hPadding: 6, vPadding: 8, spaceBetween: 8, mobileBreakpoint: 1024, fullMobileWidth: true, mobileTextAlign: "left", toggleButton: "hamburger", toggleAlign: "right", toggleColor: "#11467B", toggleSize: 24, dropdownBgColor: "#ffffff", dropdownTextColor: "#11467B", dropdownHoverColor: "#ffffff", fontFamily: "'Montserrat', system-ui, sans-serif", fontWeight: "600", textTransform: "none", dropdownTextHoverColor: "#F3361F" },
                      },
                    ],
                    spanMd: 10,
                    spanSm: 3,
                  },
                  {
                    id: "col-n",
                    span: 2,
                    blocks: [
                      {
                        id: "button-m",
                        type: "button",
                        props: { text: "Get Started", url: "/contact", align: "right", variant: "solid" },
                      },
                    ],
                    hideOnMobile: true,
                    hideOnTablet: true,
                    spanSm: 2,
                  },
                ],
                gap: 16,
                align: "center",
                stackOnMobile: false,
                paddingY: 0,
                width: "full",
                fullWidth: true,
              },
            },
          ],
          width: "boxed",
          maxWidth: 1200,
          padding: { top: 0, right: 0, bottom: 24, left: 0 },
          paddingTop: 0,
          paddingBottom: 24,
          bgColor: "#ffffff",
        },
      },
    ] as unknown as HeaderFooterBlock[],
  },
];

/* ── FOOTERS ────────────────────────────────────────────────────────────── */

const FOOTER_PRESETS: HeaderFooterPreset[] = [
  {
    id: "preset-footer-neon-grid",
    name: "Neon Grid",
    description: "Four-column command deck: brand, link clusters and a subscribe panel on a deep gradient.",
    badge: "Futuristic",
    type: "FOOTER",
    containerSettings: container({
      bgType: "gradient",
      bgGradientStart: "#0b1120",
      bgGradientEnd: "#1e1b4b",
      bgGradientAngle: 135,
      textColor: "#cbd5e1",
      cssId: "site-footer",
    }),
    blocks: [
      row(
        "f-neon-main",
        [
          col("f-neon-brand", 3, [
            logo("f-neon-logo", { imageWidth: 96 }),
            text("f-neon-tagline", "Design, build, and grow — a studio for the next web.", { textColor: "#94a3b8" }),
            socialIcons("f-neon-social"),
          ], { gapRow: 16, spanSm: 12 }),
          col("f-neon-explore", 3, [
            heading("f-neon-explore-h", "Explore", { textColor: "#f8fafc" }),
            linkList("f-neon-explore-list", ["Home", "Directory", "Pricing", "Journal"]),
          ], { gapRow: 12, spanSm: 6 }),
          col("f-neon-company", 3, [
            heading("f-neon-company-h", "Studio", { textColor: "#f8fafc" }),
            linkList("f-neon-company-list", ["About", "Careers", "Contact", "Press"]),
          ], { gapRow: 12, spanSm: 6 }),
          col("f-neon-news", 3, [
            heading("f-neon-news-h", "Join the signal", { textColor: "#f8fafc" }),
            text("f-neon-news-copy", "Monthly notes on design, growth, and web craft.", { textColor: "#94a3b8" }),
            search("f-neon-news-input", { placeholder: "Your email", style: "minimal", width: 220, textColor: "#e2e8f0", borderColor: "#334155" }),
            button("f-neon-news-btn", "Subscribe"),
          ], { gapRow: 12, spanSm: 12 }),
        ],
        { align: "start", paddingY: 48, bgColor: undefined },
      ),
      row(
        "f-neon-legal",
        [
          col("f-neon-copy", 6, [
            text("f-neon-copy-text", "© Abelo Creative. All rights reserved.", { textColor: "#64748b" }),
          ], { spanSm: 12 }),
          col("f-neon-links", 6, [
            text("f-neon-links-text", "Privacy · Terms · Cookies", { align: "right", textColor: "#64748b" }),
          ], { spanSm: 12 }),
        ],
        { paddingY: 18, bgColor: undefined, borderStyle: "solid", borderWidth: 1, borderColor: "#1e293b" },
      ),
    ],
  },
  {
    id: "preset-footer-aurora",
    name: "Aurora Wave",
    description: "Centered wordmark and social row over a violet aurora gradient — calm and modern.",
    badge: "Futuristic",
    type: "FOOTER",
    containerSettings: container({
      bgType: "gradient",
      bgGradientStart: "#1e1b4b",
      bgGradientEnd: "#0f172a",
      bgGradientAngle: 160,
      textColor: "#e2e8f0",
      cssId: "site-footer",
    }),
    blocks: [
      row(
        "f-aurora-top",
        [
          col("f-aurora-brand", 12, [
            logo("f-aurora-logo", { alignment: "center", imageWidth: 104 }),
            heading("f-aurora-tag", "Crafting the future of the web", { level: 3, align: "center", textColor: "#f8fafc" }),
            text("f-aurora-copy", "Brand, product, and growth for ambitious teams.", { align: "center", textColor: "#94a3b8" }),
            socialIcons("f-aurora-social", { color: "#a5b4fc", hoverColor: "#ffffff" }),
          ], { alignItems: "center", gapRow: 16, spanSm: 12 }),
        ],
        { align: "center", paddingY: 56, bgColor: undefined },
      ),
      row(
        "f-aurora-legal",
        [
          col("f-aurora-copy2", 12, [
            text("f-aurora-copy2-text", "© Abelo Creative · Privacy · Terms", { align: "center", textColor: "#64748b" }),
          ], { alignItems: "center", spanSm: 12 }),
        ],
        { paddingY: 16, bgColor: undefined, borderStyle: "solid", borderWidth: 1, borderColor: "#312e81" },
      ),
    ],
  },
  {
    id: "preset-footer-terminal",
    name: "Data Terminal",
    description: "Monospaced headings, contact readout and resource links on a teal→void gradient.",
    badge: "Futuristic",
    type: "FOOTER",
    containerSettings: container({
      bgType: "gradient",
      bgGradientStart: "#042f2e",
      bgGradientEnd: "#020617",
      bgGradientAngle: 120,
      textColor: "#99f6e4",
      cssId: "site-footer",
    }),
    blocks: [
      row(
        "f-term-main",
        [
          col("f-term-brand", 4, [
            logo("f-term-logo", { imageWidth: 88 }),
            text("f-term-tagline", "An independent studio shipping fast, sharp, resilient products.", { textColor: "#5eead4" }),
            contactInfo("f-term-contact", { textColor: "#5eead4" }),
          ], { gapRow: 14, spanSm: 12 }),
          col("f-term-product", 4, [
            heading("f-term-product-h", "PRODUCT", { textColor: "#f0fdfa", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", letterSpacing: 2 }),
            linkList("f-term-product-list", ["Platform", "Integrations", "Changelog", "Status"], { textColor: "#5eead4" }),
          ], { gapRow: 12, spanSm: 6 }),
          col("f-term-resources", 4, [
            heading("f-term-resources-h", "RESOURCES", { textColor: "#f0fdfa", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", letterSpacing: 2 }),
            linkList("f-term-resources-list", ["Docs", "Guides", "Support", "Community"], { textColor: "#5eead4" }),
          ], { gapRow: 12, spanSm: 6 }),
        ],
        { align: "start", paddingY: 48, bgColor: undefined },
      ),
      row(
        "f-term-legal",
        [
          col("f-term-copy", 12, [
            text("f-term-copy-text", "// © Abelo Creative — built for the long run", { textColor: "#0d9488" }),
          ], { spanSm: 12 }),
        ],
        { paddingY: 16, bgColor: undefined, borderStyle: "solid", borderWidth: 1, borderColor: "#134e4a" },
      ),
    ],
  },
  {
    id: "preset-footer-orbital",
    name: "Orbital Split",
    description: "A dominant brand panel with a subscribe module, ringed by tidy navigation clusters.",
    badge: "Futuristic",
    type: "FOOTER",
    containerSettings: container({
      bgType: "gradient",
      bgGradientStart: "#111827",
      bgGradientEnd: "#0b1120",
      bgGradientAngle: 135,
      textColor: "#cbd5e1",
      cssId: "site-footer",
    }),
    blocks: [
      row(
        "f-orbital-hero",
        [
          col("f-orbital-brand", 6, [
            logo("f-orbital-logo", { imageWidth: 108 }),
            heading("f-orbital-tag", "Orbiting your next launch", { level: 3, textColor: "#f8fafc" }),
            text("f-orbital-copy", "Strategy, design and engineering in one tight orbit.", { textColor: "#94a3b8" }),
            socialIcons("f-orbital-social", { color: "#D4A853", hoverColor: "#ffffff" }),
          ], { gapRow: 14, spanSm: 12 }),
          col("f-orbital-sub", 6, [
            heading("f-orbital-sub-h", "Newsletter", { textColor: "#f8fafc" }),
            text("f-orbital-sub-copy", "One email a month. Zero noise.", { textColor: "#94a3b8" }),
            search("f-orbital-sub-input", { placeholder: "you@company.com", style: "minimal", width: 260, textColor: "#e2e8f0", borderColor: "#334155" }),
            button("f-orbital-sub-btn", "Join orbit"),
          ], { alignItems: "flex-start", gapRow: 12, spanSm: 12 }),
        ],
        { align: "start", gap: 48, paddingY: 52, bgColor: undefined },
      ),
      row(
        "f-orbital-links",
        [
          col("f-orbital-l1", 4, [heading("f-orbital-l1h", "Product", { textColor: "#e2e8f0" }), linkList("f-orbital-l1l", ["Overview", "Features", "Pricing"])], { gapRow: 10, spanSm: 6 }),
          col("f-orbital-l2", 4, [heading("f-orbital-l2h", "Company", { textColor: "#e2e8f0" }), linkList("f-orbital-l2l", ["About", "Careers", "Blog"])], { gapRow: 10, spanSm: 6 }),
          col("f-orbital-l3", 4, [heading("f-orbital-l3h", "Legal", { textColor: "#e2e8f0" }), linkList("f-orbital-l3l", ["Privacy", "Terms", "Security"])], { gapRow: 10, spanSm: 6 }),
        ],
        { align: "start", paddingY: 32, bgColor: undefined, borderStyle: "solid", borderWidth: 1, borderColor: "#1f2937" },
      ),
    ],
  },
  {
    id: "preset-footer-hologram",
    name: "Hologram Bar",
    description: "A slim, high-gloss bar: mark on the left, quick links centered, socials on the right.",
    badge: "Futuristic",
    type: "FOOTER",
    containerSettings: container({
      bgType: "gradient",
      bgGradientStart: "#0f172a",
      bgGradientEnd: "#1e293b",
      bgGradientAngle: 90,
      textColor: "#cbd5e1",
      cssId: "site-footer",
    }),
    blocks: [
      row(
        "f-holo-bar",
        [
          col("f-holo-logo", 3, [logo("f-holo-logo-img", { imageWidth: 82 })], { spanSm: 12 }),
          col("f-holo-links", 6, [
            linkList("f-holo-links-list", ["Home", "Work", "Studio", "Contact"], { layout: "inline", align: "center", spaceBetween: 22, textColor: "#cbd5e1" }),
          ], { alignItems: "center", spanSm: 12 }),
          col("f-holo-social", 3, [
            socialIcons("f-holo-social-icons", { color: "#22d3ee", hoverColor: "#ffffff" }),
          ], { alignItems: "flex-end", spanSm: 12 }),
        ],
        { paddingY: 22, bgColor: undefined },
      ),
      row(
        "f-holo-legal",
        [
          col("f-holo-copy", 12, [
            text("f-holo-copy-text", "© Abelo Creative — handcrafted on the edge of the grid.", { align: "center", textColor: "#64748b" }),
          ], { alignItems: "center", spanSm: 12 }),
        ],
        { paddingY: 14, bgColor: undefined, borderStyle: "solid", borderWidth: 1, borderColor: "#1e293b" },
      ),
    ],
  },

  {
    id: "preset-footer-global",
    name: "Global Footer",
    description:
      "Three-column dark footer with company info, links and socials above a pale copyright strip.",
    badge: "Classic",
    type: "FOOTER",
    containerSettings: {
      width: "full",
      maxWidth: 1200,
      minHeight: 0,
      direction: "column",
      justifyContent: "flex-start",
      alignItems: "stretch",
      gapCol: 20,
      gapRow: 0,
      wrap: "nowrap",
      bgPosition: "center center",
      bgSize: "cover",
      bgRepeat: "no-repeat",
      overlayOpacity: 0,
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      margin: { top: 0, left: 0, right: 0, bottom: 0 },
      padding: { top: 0, left: 0, right: 0, bottom: 0 },
      zindex: 0,
      cssId: "",
      cssClasses: "",
    },
    blocks: [
      {
        id: "125f5376-14dc-42d8-97d3-72fce8d74801",
        type: "section",
        props: {
          rows: [
            {
              id: "0d6a4d79-086f-46fb-a2ea-993551485501",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "boxed",
                bgImage: "",
                columns: [
                  {
                    id: "8fe2243a-d1d2-450b-9b30-d2b1ad7fcb63",
                    span: 4,
                    blocks: [
                      {
                        id: "e6ea2341-5adc-4832-a0c6-8d1501b84b78",
                        type: "heading",
                        props: { text: "Company Info", align: "left", level: 6, textColor: "#ffffff" },
                      },
                      {
                        id: "7f5dca3c-cac1-4a89-b202-044cfa089061",
                        type: "logo",
                        props: {
                          alt: "Abelo Creative",
                          src: "/abelo-creative-logo.png",
                          width: 150,
                          height: 50,
                          linkTo: "/",
                          alignSelf: "center",
                          imageMaxWidth: { unit: "px", value: 100 },
                          borderRadiusTop: 100,
                          borderRadiusLeft: 100,
                          borderRadiusRight: 100,
                          borderRadiusBottom: 100,
                        },
                      },
                    ],
                    spanSm: 12,
                  },
                  {
                    id: "28588f5d-f9ea-4a18-9ba9-a6d81949eec3",
                    span: 4,
                    blocks: [
                      {
                        id: "b2422ef0-c524-4ec5-8f03-f0268fb8fde9",
                        type: "heading",
                        props: { text: "Navigation", align: "left", level: 6, textColor: "#ffffff" },
                      },
                      {
                        id: "b2188df5-4d88-4ff5-a161-4986d19be779",
                        type: "list",
                        props: {
                          items: ["First item", "Second item", "Third item"],
                          ordered: false,
                        },
                      },
                      {
                        id: "07d35fd1-4689-4d9b-be5a-633c0877f207",
                        type: "iconList",
                        props: {
                          align: "left",
                          items: [
                            { icon: "✔", link: "", text: "List Item #1" },
                            { icon: "✕", link: "", text: "List Item #2" },
                            { icon: "◉", link: "", text: "List Item #3" },
                          ],
                          layout: "list",
                          divider: false,
                          iconGap: 8,
                          iconSize: 14,
                          iconColor: "#1e40af",
                          textColor: "#ffffff",
                          applyLinkOn: "full_width",
                          spaceBetween: 0,
                          textHoverColor: "#cccccc",
                        },
                      },
                    ],
                    spanSm: 12,
                  },
                  {
                    id: "bae45347-51c3-42e6-9972-f3b3a7933cc4",
                    span: 4,
                    blocks: [
                      {
                        id: "db713253-9223-482e-9611-4d671b361dbe",
                        type: "heading",
                        props: { text: "Contacts", align: "left", level: 6, textColor: "#ffffff" },
                      },
                      {
                        id: "0290b382-edc1-462f-b0c7-d3d21ec18a1f",
                        type: "row",
                        props: {
                          gap: 24,
                          align: "stretch",
                          width: "full",
                          bgImage: "",
                          columns: [
                            {
                              id: "71553e5a-842d-4c1d-ad03-f54eb3fd66dc",
                              span: 12,
                              blocks: [],
                              spanSm: 12,
                            },
                          ],
                          paddingY: 10,
                          fullWidth: true,
                          stackOnMobile: true,
                        },
                      },
                      {
                        id: "002dadc8-c7a7-43cb-99f1-32020a0a9b3c",
                        type: "socialIcons",
                        props: {
                          gap: 16,
                          size: "sm",
                          color: "#6b7280",
                          icons: [
                            { url: "/", label: "", platform: "facebook" },
                            { url: "/", label: "", platform: "twitter" },
                            { url: "/", label: "", platform: "tiktok" },
                          ],
                          style: "filled",
                          hoverColor: "#111827",
                        },
                      },
                    ],
                    spanSm: 12,
                  },
                ],
                paddingY: 10,
                fullWidth: false,
                stackOnMobile: true,
              },
            },
          ],
          width: "full",
          bgColor: "#171717",
          bgImage: "",
          padding: { top: 30, left: 10, right: 10, bottom: 30 },
          paddingTop: 30,
          paddingBottom: 30,
        },
      },
      {
        id: "cde98bd0-b741-44eb-ac8a-5c83e934c35e",
        type: "section",
        props: {
          rows: [
            {
              id: "2fc71826-e015-41f4-9e33-a98bb24ef29d",
              type: "row",
              props: {
                gap: 24,
                align: "stretch",
                width: "boxed",
                bgImage: "",
                columns: [
                  {
                    id: "7fb2c50a-1033-4d89-8167-ae409e7c271b",
                    span: 12,
                    blocks: [
                      {
                        id: "0eb722f0-3f64-4bb5-8076-7aa4291f9093",
                        type: "text",
                        props: { align: "center", content: "<p>Copy right 2026 - Abelo Creative</p>", textColor: "#000000" },
                      },
                    ],
                    justifyContent: "center",
                    spanSm: 12,
                  },
                ],
                paddingY: 0,
                fullWidth: false,
                stackOnMobile: true,
                verticalAlign: "middle",
                padding: { top: 0, right: 0, bottom: 0, left: 0 },
              },
            },
          ],
          width: "full",
          bgColor: "#fef2f2",
          bgImage: "",
          padding: { top: 0, right: 10, bottom: 0, left: 10 },
          paddingTop: 0,
          paddingBottom: 0,
          verticalAlign: "middle",
        },
      },
    ] as unknown as HeaderFooterBlock[],
  },

  {
    id: "preset-footer-neon-grid-2",
    name: "Neon Grid (2)",
    description:
      "Edge-to-edge variant of Neon Grid with no side gutter on the footer container.",
    badge: "Full Bleed",
    type: "FOOTER",
    containerSettings: {
      width: "boxed",
      maxWidth: 1200,
      minHeight: 0,
      direction: "column",
      justifyContent: "flex-start",
      alignItems: "stretch",
      gapCol: 20,
      gapRow: 0,
      wrap: "nowrap",
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      zindex: 0,
      cssId: "site-footer",
      cssClasses: "",
      bgType: "gradient",
      bgGradientStart: "#0b1120",
      bgGradientEnd: "#1e1b4b",
      bgGradientAngle: 135,
      textColor: "#cbd5e1",
    },
    blocks: [
      {
        id: "f-neon2-main",
        type: "row",
        props: {
          columns: [
            {
              id: "f-neon2-brand",
              span: 3,
              blocks: [
                {
                  id: "f-neon2-logo",
                  type: "logo",
                  props: { src: "/abelo-creative-logo.png", alt: "Abelo Creative", linkTo: "/", imageWidth: 96, imageMaxWidth: 96, alignment: "left" },
                },
                {
                  id: "f-neon2-tagline",
                  type: "text",
                  props: { content: "Design, build, and grow — a studio for the next web.", align: "left", textColor: "#94a3b8" },
                },
                {
                  id: "f-neon2-social",
                  type: "socialIcons",
                  props: {
                    icons: [
                      { platform: "instagram", url: "#", label: "Instagram" },
                      { platform: "twitter", url: "#", label: "X" },
                      { platform: "linkedin", url: "#", label: "LinkedIn" },
                      { platform: "youtube", url: "#", label: "YouTube" },
                    ],
                    style: "minimal",
                    size: "md",
                    color: "#9ca3af",
                    hoverColor: "#ffffff",
                    gap: 16,
                  },
                },
              ],
              gapRow: 16,
              spanSm: 12,
            },
            {
              id: "f-neon2-explore",
              span: 3,
              blocks: [
                {
                  id: "f-neon2-explore-h",
                  type: "heading",
                  props: { text: "Explore", level: 4, align: "left", textColor: "#f8fafc" },
                },
                {
                  id: "f-neon2-explore-list",
                  type: "iconList",
                  props: {
                    layout: "list",
                    applyLinkOn: "full_width",
                    spaceBetween: 10,
                    iconGap: 8,
                    align: "left",
                    items: [
                      { text: "Home", icon: "", link: "#" },
                      { text: "Directory", icon: "", link: "#" },
                      { text: "Pricing", icon: "", link: "#" },
                      { text: "Journal", icon: "", link: "#" },
                    ],
                  },
                },
              ],
              gapRow: 12,
              spanSm: 12,
            },
            {
              id: "f-neon2-company",
              span: 3,
              blocks: [
                {
                  id: "f-neon2-company-h",
                  type: "heading",
                  props: { text: "Studio", level: 4, align: "left", textColor: "#f8fafc" },
                },
                {
                  id: "f-neon2-company-list",
                  type: "iconList",
                  props: {
                    layout: "list",
                    applyLinkOn: "full_width",
                    spaceBetween: 10,
                    iconGap: 8,
                    align: "left",
                    items: [
                      { text: "About", icon: "", link: "#" },
                      { text: "Careers", icon: "", link: "#" },
                      { text: "Contact", icon: "", link: "#" },
                      { text: "Press", icon: "", link: "#" },
                    ],
                  },
                },
              ],
              gapRow: 12,
              spanSm: 12,
            },
            {
              id: "f-neon2-news",
              span: 3,
              blocks: [
                {
                  id: "f-neon2-news-h",
                  type: "heading",
                  props: { text: "Join the signal", level: 4, align: "left", textColor: "#f8fafc" },
                },
                {
                  id: "f-neon2-news-copy",
                  type: "text",
                  props: { content: "Monthly notes on design, growth, and web craft.", align: "left", textColor: "#94a3b8" },
                },
                {
                  id: "f-neon2-news-input",
                  type: "search",
                  props: { placeholder: "Your email", style: "minimal", width: 220, borderRadius: 999, textColor: "#e2e8f0", borderColor: "#334155" },
                },
                {
                  id: "f-neon2-news-btn",
                  type: "button",
                  props: { text: "Subscribe", url: "#", align: "left", variant: "solid" },
                },
              ],
              gapRow: 12,
              spanSm: 12,
            },
          ],
          gap: 24,
          gapRow: 16,
          align: "start",
          stackOnMobile: true,
          width: "full",
          fullWidth: true,
          paddingY: 48,
        },
      },
      {
        id: "f-neon2-legal",
        type: "row",
        props: {
          columns: [
            {
              id: "f-neon2-copy",
              span: 6,
              blocks: [
                {
                  id: "f-neon2-copy-text",
                  type: "text",
                  props: { content: "© Abelo Creative. All rights reserved.", align: "left", textColor: "#64748b" },
                },
              ],
              spanSm: 12,
            },
            {
              id: "f-neon2-links",
              span: 6,
              blocks: [
                {
                  id: "f-neon2-links-text",
                  type: "text",
                  props: { content: "Privacy · Terms · Cookies", align: "right", textColor: "#64748b" },
                },
              ],
              spanSm: 12,
            },
          ],
          gap: 24,
          gapRow: 16,
          align: "center",
          stackOnMobile: true,
          width: "full",
          fullWidth: true,
          paddingY: 18,
          borderStyle: "solid",
          borderWidth: 1,
          borderColor: "#1e293b",
        },
      },
    ] as unknown as HeaderFooterBlock[],
  },

  {
    id: "preset-footer-abelo",
    name: "Abelo Creative Footer",
    description:
      "Deep navy four-column agency footer with brand blurb, company links, services and contact details.",
    badge: "Agency",
    type: "FOOTER",
    containerSettings: {
      width: "boxed",
      maxWidth: 1200,
      minHeight: 0,
      direction: "column",
      justifyContent: "flex-start",
      alignItems: "stretch",
      gapCol: 20,
      gapRow: 0,
      wrap: "nowrap",
      bgColor: "#0B1B2B",
      bgPosition: "center center",
      bgSize: "cover",
      bgRepeat: "no-repeat",
      overlayOpacity: 0,
      borderStyle: "none",
      borderWidth: 0,
      borderRadius: 0,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 0, right: 24, bottom: 0, left: 24 },
      zindex: 0,
      cssId: "",
      cssClasses: "",
      textColor: "#ffffff",
    },
    blocks: [
      {
        id: "sec-14",
        type: "section",
        props: {
          rows: [
            {
              id: "row-13",
              type: "row",
              props: {
                columns: [
                  {
                    id: "col-t",
                    span: 5,
                    blocks: [
                      {
                        id: "logo-q",
                        type: "logo",
                        props: { src: "/abelo-creative-logo.png", alt: "Abelo Creative", linkTo: "/", imageWidth: 132, imageHeight: 106 },
                      },
                      {
                        id: "text-r",
                        type: "text",
                        props: { content: "<p style=\"max-width:30rem;line-height:1.8;color:#B6C2CF\">Abelo Creative — Website design & development. From the design phase to launching and ongoing site maintenance.</p>", align: "left" },
                      },
                      {
                        id: "social-s",
                        type: "socialIcons",
                        props: {
                          icons: [
                            { platform: "facebook", url: "https://www.facebook.com/abelocreative", label: "Facebook" },
                            { platform: "linkedin", url: "https://www.linkedin.com/in/juanito-abelo-03038640/", label: "LinkedIn" },
                          ],
                          style: "filled",
                          size: "md",
                          color: "#B6C2CF",
                          hoverColor: "#ffffff",
                          gap: 16,
                        },
                      },
                    ],
                    spanSm: 12,
                  },
                  {
                    id: "col-w",
                    span: 2,
                    blocks: [
                      {
                        id: "heading-u",
                        type: "heading",
                        props: { text: "Company", level: 5, align: "left", textColor: "#ffffff", fontSize: 12, fontWeight: "700", letterSpacing: 1.4, textTransform: "uppercase", fontFamily: "'Montserrat', system-ui, sans-serif" },
                      },
                      {
                        id: "menu-v",
                        type: "menu",
                        props: { menuId: "footer", orientation: "vertical", style: "links", align: "left", gap: 10, hPadding: 0, vPadding: 0, textColor: "#B6C2CF", hoverColor: "#F3361F", fontSize: 14, mobileMenuStyle: "static" },
                      },
                    ],
                    spanSm: 12,
                  },
                  {
                    id: "col-z",
                    span: 2,
                    blocks: [
                      {
                        id: "heading-x",
                        type: "heading",
                        props: { text: "Services", level: 5, align: "left", textColor: "#ffffff", fontSize: 12, fontWeight: "700", letterSpacing: 1.4, textTransform: "uppercase", fontFamily: "'Montserrat', system-ui, sans-serif" },
                      },
                      {
                        id: "text-y",
                        type: "text",
                        props: { content: "<p style=\"color:#B6C2CF;line-height:2.1\"><a href=\"/services\" style=\"color:inherit;text-decoration:none\">Graphic Design</a></p><p style=\"color:#B6C2CF;line-height:2.1\"><a href=\"/services\" style=\"color:inherit;text-decoration:none\">Web Development</a></p><p style=\"color:#B6C2CF;line-height:2.1\"><a href=\"/services\" style=\"color:inherit;text-decoration:none\">SEO Optimisation</a></p>", align: "left" },
                      },
                    ],
                    spanSm: 12,
                  },
                  {
                    id: "col-12",
                    span: 3,
                    blocks: [
                      {
                        id: "heading-10",
                        type: "heading",
                        props: { text: "Get in touch", level: 5, align: "left", textColor: "#ffffff", fontSize: 12, fontWeight: "700", letterSpacing: 1.4, textTransform: "uppercase", fontFamily: "'Montserrat', system-ui, sans-serif" },
                      },
                      {
                        id: "contact-11",
                        type: "contactInfo",
                        props: { showPhone: true, showEmail: true, showAddress: true, showHours: false, phone: "+63 915 359 2221", email: "info@abelocreative.com", address: "Cebu City, Philippines", hours: "", separator: "newline", iconStyle: "emoji", textColor: "#B6C2CF" },
                      },
                    ],
                    spanSm: 12,
                  },
                ],
                gap: 32,
                align: "flex-start",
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
          paddingTop: 64,
          paddingBottom: 40,
          textColor: "#ffffff",
          headingColor: "#ffffff",
        },
      },
      {
        id: "sec-19",
        type: "section",
        props: {
          rows: [
            {
              id: "row-18",
              type: "row",
              props: {
                columns: [
                  {
                    id: "col-17",
                    span: 12,
                    blocks: [
                      {
                        id: "divider-15",
                        type: "divider",
                        props: {},
                      },
                      {
                        id: "text-16",
                        type: "text",
                        props: { content: "<p style=\"text-align:center;font-size:13px;color:#8A98A8;margin-top:20px\">© Abelo Creative. All rights reserved.</p>", align: "center" },
                      },
                    ],
                    spanSm: 12,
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
          paddingTop: 0,
          paddingBottom: 28,
          textColor: "#8A98A8",
        },
      },
    ] as unknown as HeaderFooterBlock[],
  },
];

/* ── Public API ─────────────────────────────────────────────────────────── */

export const ALL_HEADER_FOOTER_PRESETS: HeaderFooterPreset[] = [
  ...HEADER_PRESETS,
  ...FOOTER_PRESETS,
];

export { HEADER_PRESETS, FOOTER_PRESETS };

export function getPresetById(id: string): HeaderFooterPreset | undefined {
  return ALL_HEADER_FOOTER_PRESETS.find((preset) => preset.id === id);
}

/** Serialize a preset to the exact `data` shape the builder stores. */
export function serializePreset(preset: HeaderFooterPreset): string {
  return JSON.stringify({
    blocks: preset.blocks,
    containerSettings: preset.containerSettings,
  });
}

/** Menus passed to the renderer when showing gallery previews. */
export const PRESET_PREVIEW_MENUS = {
  header: [
    { id: "p-home", label: "Home", href: "/" },
    { id: "p-work", label: "Work", href: "#" },
    { id: "p-studio", label: "Studio", href: "#" },
    { id: "p-contact", label: "Contact", href: "#" },
  ],
  footer: [],
};
