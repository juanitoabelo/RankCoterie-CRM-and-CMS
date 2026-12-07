/**
 * Rank Coterie — Global Style Guide.
 *
 * Site-wide look-and-feel backed by the per-tenant `Tenant.theme` JSON field.
 * Unlike the per-block style guide (`lib/page-builder/style.ts`), this guide is
 * global: it sets colors, fonts for headings/body/buttons/links, and a default
 * font family. It emits CSS at `:root`/site scope so every public page inherits
 * it, and per-block styles override it where they are set.
 */

import sanitizeHtmlLib from "sanitize-html";

export interface StyleGuideFonts {
  /** Font family for heading tags (h1–h6). */
  heading: string;
  /** Font family for body text / descriptions. */
  body: string;
}

export const FONT_STACKS = [
  { label: "Inter", value: "'Inter', system-ui, sans-serif" },
  { label: "DM Sans", value: "'DM Sans', system-ui, sans-serif" },
  { label: "Plus Jakarta Sans", value: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { label: "Manrope", value: "'Manrope', system-ui, sans-serif" },
  { label: "Outfit", value: "'Outfit', system-ui, sans-serif" },
  { label: "Roboto", value: "'Roboto', system-ui, sans-serif" },
  { label: "Open Sans", value: "'Open Sans', system-ui, sans-serif" },
  { label: "Lato", value: "'Lato', system-ui, sans-serif" },
  { label: "Montserrat", value: "'Montserrat', system-ui, sans-serif" },
  { label: "Poppins", value: "'Poppins', system-ui, sans-serif" },
  { label: "Playfair Display", value: "'Playfair Display', Georgia, serif" },
  { label: "Lora", value: "'Lora', Georgia, serif" },
  { label: "Merriweather", value: "'Merriweather', Georgia, serif" },
  { label: "Geist Sans", value: "var(--font-geist-sans), system-ui, sans-serif" },
  { label: "System Sans", value: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
] as const;

export interface StyleGuide {
  /** Page / site background color. */
  background: string;
  /** Default text (foreground) color. */
  text: string;
  /** Brand / accent color (buttons, highlights, active nav). */
  accent: string;
  /** Heading color (falls back to `text` when empty). */
  headingColor: string;
  fonts: StyleGuideFonts;
  /** Link color. */
  linkColor: string;
  /** Link hover color. */
  linkHoverColor: string;
  /** Button background color (falls back to `accent` when empty). */
  buttonBg: string;
  /** Button text color. */
  buttonText: string;
}

export const DEFAULT_STYLE_GUIDE: StyleGuide = {
  background: "#ffffff",
  text: "#171717",
  accent: "#2563eb",
  headingColor: "#111827",
  fonts: {
    heading: "var(--font-inter), system-ui, sans-serif",
    body: "var(--font-inter), system-ui, sans-serif",
  },
  linkColor: "#2563eb",
  linkHoverColor: "#1d4ed8",
  buttonBg: "#2563eb",
  buttonText: "#ffffff",
};

function esc(s: string): string {
  return s.replace(/[^a-zA-Z0-9#(),.'\s_-]/g, "");
}

const SAFE_TAGS = new Set([
  "a", "abbr", "address", "article", "aside", "b", "bdi", "bdo", "blockquote",
  "br", "button", "caption", "cite", "code", "col", "colgroup", "data", "dd",
  "del", "details", "dfn", "div", "dl", "dt", "em", "figcaption", "figure",
  "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "i", "img",
  "ins", "kbd", "label", "li", "main", "mark", "nav", "ol", "p", "picture",
  "pre", "q", "rp", "rt", "ruby", "s", "samp", "section", "small", "source",
  "span", "strong", "sub", "summary", "sup", "table", "tbody", "td", "tfoot",
  "th", "thead", "time", "tr", "u", "ul", "var", "wbr",
]);
const SAFE_ATTRS = new Set([
  "href", "src", "alt", "title", "class", "id", "style", "colspan", "rowspan",
  "headers", "scope", "start", "type", "value", "datetime", "name", "target",
  "rel", "role", "aria-label", "aria-hidden", "tabindex", "dir", "lang",
  "width", "height", "loading", "srcset", "sizes", "media", "disabled", "span",
]);
const COLOR = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^hsla?\([\d\s.,%deg]+\)$/i, /^[a-z]+$/i];
const LENGTH = [/^\d+(?:\.\d+)?(?:px|em|rem|%|pt|vw|vh)$/i, /^0$/];
const SAFE_STYLES: Record<string, RegExp[]> = {
  color: COLOR,
  "background-color": COLOR,
  "font-size": LENGTH,
  "font-weight": [/^(?:normal|bold|bolder|lighter|[1-9]00)$/i],
  "font-style": [/^(?:normal|italic|oblique)$/i],
  "text-align": [/^(?:left|right|center|justify)$/i],
  "text-decoration": [/^(?:none|underline|line-through|overline)(?:\s+(?:none|underline|line-through|overline))*$/i],
  "line-height": [/^(?:normal|\d+(?:\.\d+)?(?:px|em|rem|%)?)$/i],
  margin: LENGTH,
  "margin-top": LENGTH,
  "margin-right": LENGTH,
  "margin-bottom": LENGTH,
  "margin-left": LENGTH,
  padding: LENGTH,
  "padding-top": LENGTH,
  "padding-right": LENGTH,
  "padding-bottom": LENGTH,
  "padding-left": LENGTH,
};

/**
 * Sanitize untrusted HTML with a strict allowlist.
 *
 * Uses the `sanitize-html` parser (not regexes) so entity-encoded or
 * whitespace-obfuscated `javascript:` URLs, malformed tags, and mutation
 * tricks are handled correctly. Only known-safe tags/attributes/schemes and a
 * small set of CSS properties survive.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return "";
  return sanitizeHtmlLib(html, {
    allowedTags: [...SAFE_TAGS],
    allowedAttributes: { "*": [...SAFE_ATTRS] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"], source: ["http", "https"] },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    allowedStyles: { "*": SAFE_STYLES },
    transformTags: {
      a: (tagName, attribs) => {
        if (attribs.target === "_blank") {
          const rel = new Set((attribs.rel ?? "").split(/\s+/).filter(Boolean));
          rel.add("noopener");
          rel.add("noreferrer");
          attribs.rel = [...rel].join(" ");
        }
        return { tagName, attribs };
      },
    },
  });
}

/**
 * Flatten a `StyleGuide` into CSS variable declarations for `:root`. Color
 * values are emitted unquoted — a quoted string is not a valid `<color>` and
 * would make consuming declarations invalid at computed-value time. Font
 * stacks keep their own embedded quotes from the source values.
 */
export function styleGuideVars(guide: StyleGuide): string {
  const lines: string[] = [];
  const push = (varName: string, value: string) => {
    if (value) lines.push(`  ${varName}: ${esc(value)};`);
  };
  const pushFont = (varName: string, value: string) => {
    if (value) lines.push(`  ${varName}: ${esc(value)};`);
  };
  push("--sg-background", guide.background);
  push("--sg-text", guide.text);
  push("--sg-accent", guide.accent);
  push("--sg-heading-color", guide.headingColor);
  push("--sg-link", guide.linkColor);
  push("--sg-link-hover", guide.linkHoverColor);
  push("--sg-btn-bg", guide.buttonBg);
  push("--sg-btn-text", guide.buttonText);
  pushFont("--sg-heading-font", guide.fonts.heading);
  pushFont("--sg-body-font", guide.fonts.body);
  return lines.join("\n");
}

/**
 * Generate the full global CSS block for a style guide. Sprinkles reusable
 * rules so Tailwind utilities and the hard-coded block renderers pick the
 * guide up, while the `--sg-*` variables let components reference values.
 */
export function renderGlobalStyleGuide(guide: StyleGuide): string {
  const vars = styleGuideVars(guide);
  const headingFont = `var(--sg-heading-font, ui-sans-serif, system-ui, sans-serif)`;
  const bodyFont = `var(--sg-body-font, Arial, Helvetica, sans-serif)`;
  const link = `var(--sg-link)`;
  const linkHover = `var(--sg-link-hover)`;
  const btnBg = `var(--sg-btn-bg, var(--sg-accent))`;
  const btnText = `var(--sg-btn-text, #ffffff)`;

  // The rule set is emitted into @layer base (not the implicit global layer)
  // so Tailwind utilities such as `text-white` can still override the theme.
  // An un-layered `a { color }` would beat every layered utility in the
  // cascade (un-layered author CSS always wins over layered CSS).
  return `@layer base {
:root {
${vars}
  --background: var(--sg-background, #ffffff);
  --foreground: var(--sg-text, #171717);
}
body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: ${bodyFont};
}
h1, h2, h3, h4, h5, h6 {
  font-family: ${headingFont};
  color: var(--sg-heading-color, var(--foreground));
}
a {
  color: ${link};
}
a:hover {
  color: ${linkHover};
}
.btn, .sg-btn {
  display: inline-block;
  background-color: ${btnBg};
  color: ${btnText};
}
}
`;
}
