import { mergeAttributes, Node } from "@tiptap/core";

export type ImageAlign = "left" | "center" | "right";

function normalizeAlign(value: string | null | undefined): ImageAlign {
  return value === "left" || value === "right" ? value : "center";
}

function normalizeMargin(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^\d+(?:\.\d+)?px$/i.test(trimmed)) return trimmed.toLowerCase();
  if (/^0$/.test(trimmed)) return "0px";
  return fallback;
}

/**
 * Block-level image node for the rich text editor.
 * Keeps existing <img> tags in saved HTML and lets the toolbar insert new ones.
 * Width and alignment are stored in HTML that passes sanitizeHtml:
 * <figure style="text-align: ...; margin-top: ..."><img width="..."></figure>
 */
export const Image = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      title: { default: null },
      width: { default: null },
      align: { default: "center" },
      marginTop: { default: "12px" },
      marginRight: { default: "0px" },
      marginBottom: { default: "12px" },
      marginLeft: { default: "0px" },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure",
        getAttrs: (element) => {
          const figure = element as HTMLElement;
          const img = figure.querySelector("img");
          if (!img) return false;
          return {
            src: img.getAttribute("src"),
            alt: img.getAttribute("alt"),
            title: img.getAttribute("title"),
            width: img.getAttribute("width") || null,
            align: normalizeAlign(figure.style.textAlign),
            marginTop: normalizeMargin(figure.style.marginTop, "12px"),
            marginRight: normalizeMargin(figure.style.marginRight, "0px"),
            marginBottom: normalizeMargin(figure.style.marginBottom, "12px"),
            marginLeft: normalizeMargin(figure.style.marginLeft, "0px"),
          };
        },
      },
      { tag: "img[src]" },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const src = HTMLAttributes.src as string | null;
    const alt = HTMLAttributes.alt as string | null;
    const title = HTMLAttributes.title as string | null;
    const width = HTMLAttributes.width as string | null;
    const align = normalizeAlign(HTMLAttributes.align as string | null);
    const marginTop = normalizeMargin(HTMLAttributes.marginTop as string | null, "12px");
    const marginRight = normalizeMargin(HTMLAttributes.marginRight as string | null, "0px");
    const marginBottom = normalizeMargin(HTMLAttributes.marginBottom as string | null, "12px");
    const marginLeft = normalizeMargin(HTMLAttributes.marginLeft as string | null, "0px");
    const imgAttrs: Record<string, string> = {};
    if (src) imgAttrs.src = src;
    if (alt) imgAttrs.alt = alt;
    if (title) imgAttrs.title = title;
    if (width) imgAttrs.width = width;

    return [
      "figure",
      mergeAttributes({
        "data-rte-image": "",
        style: `text-align: ${align}; margin-top: ${marginTop}; margin-right: ${marginRight}; margin-bottom: ${marginBottom}; margin-left: ${marginLeft};`,
      }),
      ["img", imgAttrs],
    ];
  },
});
