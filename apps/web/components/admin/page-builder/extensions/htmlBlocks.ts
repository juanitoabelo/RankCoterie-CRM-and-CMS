import { Extension, Mark, Node, mergeAttributes } from "@tiptap/react";

const COMMON_ATTRS = {
  class: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute("class"),
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes.class ? { class: attributes.class as string } : {},
  },
  id: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute("id"),
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes.id ? { id: attributes.id as string } : {},
  },
  style: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute("style"),
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes.style ? { style: attributes.style as string } : {},
  },
};

function blockWrapper(name: string, tag: string, content = "block+") {
  return Node.create({
    name,
    group: "block",
    content,
    defining: true,
    addAttributes() {
      return { ...COMMON_ATTRS };
    },
    parseHTML() {
      return [{ tag }];
    },
    renderHTML({ HTMLAttributes }) {
      return [tag, mergeAttributes(HTMLAttributes), 0];
    },
  });
}

/** Generic block wrappers so common HTML containers survive visual editing. */
export const HtmlDiv = blockWrapper("htmlDiv", "div", "block*");
export const HtmlSection = blockWrapper("htmlSection", "section");
export const HtmlArticle = blockWrapper("htmlArticle", "article");
export const HtmlAside = blockWrapper("htmlAside", "aside");
export const HtmlHeader = blockWrapper("htmlHeader", "header");
export const HtmlFooter = blockWrapper("htmlFooter", "footer");
export const HtmlMain = blockWrapper("htmlMain", "main");
export const HtmlNav = blockWrapper("htmlNav", "nav");
export const HtmlFigure = blockWrapper("htmlFigure", "figure");
export const HtmlFigcaption = blockWrapper("htmlFigcaption", "figcaption", "inline*");
export const HtmlAddress = blockWrapper("htmlAddress", "address");
export const HtmlDetails = blockWrapper("htmlDetails", "details");
export const HtmlSummary = blockWrapper("htmlSummary", "summary", "inline*");

export const HtmlTable = Node.create({
  name: "htmlTable",
  group: "block",
  content: "(htmlCaption | htmlColgroup | htmlThead | htmlTbody | htmlTfoot | htmlTr)+",
  defining: true,
  addAttributes() {
    return { ...COMMON_ATTRS };
  },
  parseHTML() {
    return [{ tag: "table" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["table", mergeAttributes(HTMLAttributes), 0];
  },
});

const tableSection = (name: string, tag: string, content: string) =>
  Node.create({
    name,
    content,
    defining: true,
    addAttributes() {
      return { ...COMMON_ATTRS };
    },
    parseHTML() {
      return [{ tag }];
    },
    renderHTML({ HTMLAttributes }) {
      return [tag, mergeAttributes(HTMLAttributes), 0];
    },
  });

export const HtmlThead = tableSection("htmlThead", "thead", "htmlTr+");
export const HtmlTbody = tableSection("htmlTbody", "tbody", "htmlTr+");
export const HtmlTfoot = tableSection("htmlTfoot", "tfoot", "htmlTr+");
export const HtmlTr = tableSection("htmlTr", "tr", "(htmlTh | htmlTd)+");
export const HtmlCaption = tableSection("htmlCaption", "caption", "inline*");
export const HtmlColgroup = tableSection("htmlColgroup", "colgroup", "htmlCol*");
export const HtmlCol = Node.create({
  name: "htmlCol",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      ...COMMON_ATTRS,
      span: {
        default: null,
        parseHTML: (element) => element.getAttribute("span"),
        renderHTML: (attributes) => (attributes.span ? { span: attributes.span as string } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "col" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["col", mergeAttributes(HTMLAttributes)];
  },
});

const tableCell = (name: string, tag: string) =>
  Node.create({
    name,
    content: "block+",
    defining: true,
    isolating: true,
    addAttributes() {
      return {
        ...COMMON_ATTRS,
        colspan: {
          default: null,
          parseHTML: (element) => element.getAttribute("colspan"),
          renderHTML: (attributes) => (attributes.colspan ? { colspan: attributes.colspan as string } : {}),
        },
        rowspan: {
          default: null,
          parseHTML: (element) => element.getAttribute("rowspan"),
          renderHTML: (attributes) => (attributes.rowspan ? { rowspan: attributes.rowspan as string } : {}),
        },
      };
    },
    parseHTML() {
      return [{ tag }];
    },
    renderHTML({ HTMLAttributes }) {
      return [tag, mergeAttributes(HTMLAttributes), 0];
    },
  });

export const HtmlTd = tableCell("htmlTd", "td");
export const HtmlTh = tableCell("htmlTh", "th");

/** Preserve inline <span class/id/style> so custom markup keeps wrappers. */
export const HtmlSpan = Mark.create({
  name: "htmlSpan",
  parseHTML() {
    return [{ tag: "span" }];
  },
  addAttributes() {
    return { ...COMMON_ATTRS };
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

/**
 * Keep class/id/style on block nodes that the visual editor already
 * understands so authored markup survives a source → visual → source cycle.
 */
export const PreserveBlockAttributes = Extension.create({
  name: "preserveBlockAttributes",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "blockquote", "bulletList", "orderedList", "listItem", "codeBlock", "horizontalRule"],
        attributes: {
          class: {
            default: null,
            parseHTML: (element) => element.getAttribute("class"),
            renderHTML: (attributes) =>
              attributes.class ? { class: attributes.class as string } : {},
          },
          id: {
            default: null,
            parseHTML: (element) => element.getAttribute("id"),
            renderHTML: (attributes) =>
              attributes.id ? { id: attributes.id as string } : {},
          },
          style: {
            default: null,
            parseHTML: (element) => element.getAttribute("style"),
            renderHTML: (attributes) =>
              attributes.style ? { style: attributes.style as string } : {},
          },
        },
      },
    ];
  },
});

export const HtmlImage = Node.create({
  name: "htmlImage",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      ...COMMON_ATTRS,
      src: { default: null, parseHTML: (el) => el.getAttribute("src"), renderHTML: (a) => a.src ? { src: a.src as string } : {} },
      alt: { default: null, parseHTML: (el) => el.getAttribute("alt"), renderHTML: (a) => a.alt != null ? { alt: a.alt as string } : {} },
      title: { default: null, parseHTML: (el) => el.getAttribute("title"), renderHTML: (a) => a.title ? { title: a.title as string } : {} },
      width: { default: null, parseHTML: (el) => el.getAttribute("width"), renderHTML: (a) => a.width ? { width: a.width as string } : {} },
      height: { default: null, parseHTML: (el) => el.getAttribute("height"), renderHTML: (a) => a.height ? { height: a.height as string } : {} },
      loading: { default: null, parseHTML: (el) => el.getAttribute("loading"), renderHTML: (a) => a.loading ? { loading: a.loading as string } : {} },
    };
  },
  parseHTML() { return [{ tag: "img[src]" }]; },
  renderHTML({ HTMLAttributes }) { return ["img", mergeAttributes(HTMLAttributes)]; },
});

export const HTML_BLOCK_EXTENSIONS = [
  HtmlDiv,
  HtmlSection,
  HtmlArticle,
  HtmlAside,
  HtmlHeader,
  HtmlFooter,
  HtmlMain,
  HtmlNav,
  HtmlFigure,
  HtmlFigcaption,
  HtmlAddress,
  HtmlDetails,
  HtmlSummary,
  HtmlTable,
  HtmlThead,
  HtmlTbody,
  HtmlTfoot,
  HtmlTr,
  HtmlCaption,
  HtmlColgroup,
  HtmlCol,
  HtmlTd,
  HtmlTh,
  HtmlSpan,
  HtmlImage,
  PreserveBlockAttributes,
];
