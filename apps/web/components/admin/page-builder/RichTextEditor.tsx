"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color } from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { HTML_BLOCK_EXTENSIONS } from "./extensions/htmlBlocks";
import { Image } from "./extensions/image";
import { Subscript, Superscript } from "./extensions/formatting";
import MediaLibraryPicker from "./MediaLibraryPicker";

function ToolButton({
  label,
  title,
  active,
  disabled,
  onClick,
}: {
  label: React.ReactNode;
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md px-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
        active
          ? "bg-zinc-900 text-white"
          : "text-zinc-600 hover:bg-zinc-200/70"
      }`}
    >
      {label}
    </button>
  );
}

function ToolDivider() {
  return <span className="mx-0.5 h-5 w-px shrink-0 bg-zinc-200" />;
}

type ToolMenuItem = {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  shortcut?: string;
  separatorBefore?: boolean;
};

function ToolMenu({
  id,
  label,
  items,
  openMenu,
  setOpenMenu,
}: {
  id: string;
  label: string;
  items: ToolMenuItem[];
  openMenu: string | null;
  setOpenMenu: React.Dispatch<React.SetStateAction<string | null>>;
}) {
  const open = openMenu === id;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as globalThis.Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open, setOpenMenu]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpenMenu(open ? null : id)}
        className={`flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
          open ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-200/70"
        }`}
      >
        {label}
        <span className="text-[9px] opacity-70">▾</span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-30 mt-1 max-h-96 min-w-56 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-1 shadow-lg"
        >
          {items.map((item, index) => (
            <div key={`${item.label}-${index}`}>
              {item.separatorBefore && <div className="my-1 h-px bg-zinc-200" />}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  if (item.disabled) return;
                  item.onClick();
                  setOpenMenu(null);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  item.active
                    ? "bg-amber-100 font-semibold text-amber-950"
                    : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <span>{item.label}</span>
                {item.shortcut && (
                  <span className="shrink-0 text-[10px] text-zinc-400">{item.shortcut}</span>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function escapeHtmlText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function plainTextToHtml(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => `<p>${line ? escapeHtmlText(line) : "<br>"}</p>`)
    .join("");
}

const SPECIAL_CHARACTERS = [
  "©", "®", "™", "°", "±", "×", "÷", "€", "£", "¥", "§", "•", "–", "—",
  "“", "”", "‘", "’", "…", "←", "→", "↑", "↓", "✓", "✗", "♥", "★", "•",
];
const IMAGE_SIZE_PRESETS = [
  { value: "original", label: "Original size", width: null as string | null },
  { value: "small", label: "Small (320px)", width: "320" },
  { value: "medium", label: "Medium (640px)", width: "640" },
  { value: "large", label: "Large (960px)", width: "960" },
  { value: "full", label: "Full width (100%)", width: "100%" },
  { value: "custom", label: "Custom width", width: null },
];

type ImageAlign = "left" | "center" | "right";
type ImagePosition = "cursor" | "start" | "end";
type ImageMarginSide = "top" | "right" | "bottom" | "left";
type ImageMargins = Record<ImageMarginSide, string>;

const DEFAULT_IMAGE_MARGINS: ImageMargins = { top: "12", right: "0", bottom: "12", left: "0" };
const IMAGE_MARGIN_SIDES: { side: ImageMarginSide; label: string }[] = [
  { side: "top", label: "Top" },
  { side: "right", label: "Right" },
  { side: "bottom", label: "Bottom" },
  { side: "left", label: "Left" },
];

function marginNumberFromStyle(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const match = /^(\d+(?:\.\d+)?)px$/i.exec(value.trim());
  return match ? String(Math.round(parseFloat(match[1]))) : fallback;
}

function marginStyleFromInput(value: string, fallback: string): string {
  const parsed = parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return `${fallback}px`;
  return `${parsed}px`;
}

type SelectedImageState = {
  width: string | null;
  align: ImageAlign;
  canMoveUp: boolean;
  canMoveDown: boolean;
};

function sizeValueFromWidth(width: string | null | undefined): string {
  if (!width) return "original";
  const preset = IMAGE_SIZE_PRESETS.find(
    (item) => item.value !== "original" && item.value !== "custom" && item.width === width,
  );
  return preset ? preset.value : "custom";
}

function normalizeAlign(value: string | null | undefined): ImageAlign {
  return value === "left" || value === "right" ? value : "center";
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write your content…",
  minHeight = 160,
  showSource = false,
  textColor,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  showSource?: boolean;
  textColor?: string;
}) {
  const [sourceMode, setSourceMode] = useState(false);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [imageSize, setImageSize] = useState("original");
  const [imageCustomWidth, setImageCustomWidth] = useState("640");
  const [imageAlign, setImageAlign] = useState<ImageAlign>("center");
  const [imagePosition, setImagePosition] = useState<ImagePosition>("cursor");
  const [imageMargins, setImageMargins] = useState<ImageMargins>(DEFAULT_IMAGE_MARGINS);
  const [selectedImage, setSelectedImage] = useState<SelectedImageState | null>(null);
  const [selectedImageSize, setSelectedImageSize] = useState("original");
  const [selectedImageCustomWidth, setSelectedImageCustomWidth] = useState("640");
  const [selectedImageMargins, setSelectedImageMargins] = useState<ImageMargins>(DEFAULT_IMAGE_MARGINS);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [specialCharOpen, setSpecialCharOpen] = useState(false);
  const [tablePanelOpen, setTablePanelOpen] = useState(false);
  const [tableRows, setTableRows] = useState("3");
  const [tableCols, setTableCols] = useState("3");
  const [tableHeader, setTableHeader] = useState(true);
  const [draft, setDraft] = useState(value);
  const lastEmittedRef = useRef(value);
  // Raw HTML most recently authored in source mode (before TipTap normalizes it).
  const lastSourceRef = useRef(value);
  const visuallyEditedRef = useRef(false);
  // Suppress onUpdate while we programmatically sync content during mode toggles.
  const suppressUpdateRef = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true, defaultProtocol: "https" }),
      Image,
      Superscript,
      Subscript,
      Placeholder.configure({ placeholder }),
      TextStyle,
      Color,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      ...HTML_BLOCK_EXTENSIONS,
    ],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      if (suppressUpdateRef.current) return;
      const html = editor.getHTML();
      if (html === lastEmittedRef.current) return;
      lastEmittedRef.current = html;
      visuallyEditedRef.current = true;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === lastEmittedRef.current) return;
    editor.commands.setContent(value, { emitUpdate: false });
    lastEmittedRef.current = value;
    lastSourceRef.current = value;
    setDraft(value);
    visuallyEditedRef.current = false;
  }, [value, editor]);

  // Keep the selected-image controls in sync with the image node selection.
  useEffect(() => {
    if (!editor) return;
    const syncSelectedImage = () => {
      const block = getImageBlock();
      if (!block) {
        setSelectedImage(null);
        return;
      }
      const width = (block.node.attrs.width as string | null) ?? null;
      const align = normalizeAlign(block.node.attrs.align as string | null);
      const size = sizeValueFromWidth(width);
      setSelectedImage({
        width,
        align,
        canMoveUp: block.index > 0,
        canMoveDown: block.index < block.parent.childCount - 1,
      });
      setSelectedImageSize(size);
      if (size === "custom") setSelectedImageCustomWidth(width ?? "640");
      setSelectedImageMargins({
        top: marginNumberFromStyle(block.node.attrs.marginTop as string | null, DEFAULT_IMAGE_MARGINS.top),
        right: marginNumberFromStyle(block.node.attrs.marginRight as string | null, DEFAULT_IMAGE_MARGINS.right),
        bottom: marginNumberFromStyle(block.node.attrs.marginBottom as string | null, DEFAULT_IMAGE_MARGINS.bottom),
        left: marginNumberFromStyle(block.node.attrs.marginLeft as string | null, DEFAULT_IMAGE_MARGINS.left),
      });
    };
    editor.on("selectionUpdate", syncSelectedImage);
    editor.on("transaction", syncSelectedImage);
    syncSelectedImage();
    return () => {
      editor.off("selectionUpdate", syncSelectedImage);
      editor.off("transaction", syncSelectedImage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  const toggleSource = () => {
    if (!editor) return;
    if (sourceMode) {
      // Source → Visual. Parse the raw HTML and remember the raw source so an
      // unedited round-trip can restore it exactly (TipTap normalizes HTML).
      suppressUpdateRef.current = true;
      editor.commands.setContent(draft, { emitUpdate: false });
      lastEmittedRef.current = draft;
      lastSourceRef.current = draft;
      visuallyEditedRef.current = false;
      editor.setEditable(true);
      setSourceMode(false);
      setTimeout(() => {
        suppressUpdateRef.current = false;
        // Sync baseline to the editor's normalized form so a late async onUpdate
        // doesn't mark the content as a user edit and discard the raw source.
        const normalized = editor.getHTML();
        lastEmittedRef.current = normalized;
      }, 0);
      onChange(draft);
    } else {
      // Visual → Source. If nothing was edited visually, keep the raw source
      // the author typed instead of TipTap's normalized output.
      const currentHtml = editor.getHTML();
      const nextSource = visuallyEditedRef.current ? currentHtml : lastSourceRef.current;
      setDraft(nextSource);
      lastSourceRef.current = nextSource;
      lastEmittedRef.current = nextSource;
      editor.setEditable(false);
      setSourceMode(true);
    }
  };

  function getImageBlock() {
    if (!editor || !editor.isActive("image")) return null;
    const { state } = editor;
    const start = state.selection.from;
    const $pos = state.doc.resolve(start);
    const parent = $pos.parent;
    const index = $pos.index($pos.depth);
    const node = parent.child(index);
    if (node.type.name !== "image") return null;
    return { parent, index, node, start };
  }

  function updateSelectedSize(size: string) {
    if (!editor) return;
    if (size === "custom") {
      setSelectedImageSize("custom");
      const parsed = parseInt(selectedImageCustomWidth, 10);
      if (!(parsed > 0)) return;
      editor.chain().focus().updateAttributes("image", { width: String(parsed) }).run();
      return;
    }
    const preset = IMAGE_SIZE_PRESETS.find((item) => item.value === size);
    setSelectedImageSize(size);
    editor.chain().focus().updateAttributes("image", { width: preset?.width ?? null }).run();
  }

  function updateSelectedCustomWidth(value: string) {
    setSelectedImageCustomWidth(value);
    if (!editor) return;
    const parsed = parseInt(value, 10);
    if (!(parsed > 0)) return;
    editor.chain().focus().updateAttributes("image", { width: String(parsed) }).run();
  }

  function updateSelectedAlign(align: ImageAlign) {
    if (!editor) return;
    editor.chain().focus().updateAttributes("image", { align }).run();
  }

  function updateSelectedMargin(side: ImageMarginSide, value: string) {
    setSelectedImageMargins((current) => ({ ...current, [side]: value }));
    if (!editor) return;
    if (value.trim() === "") return;
    const parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const attr = `margin${side.charAt(0).toUpperCase()}${side.slice(1)}`;
    editor.chain().focus().updateAttributes("image", { [attr]: `${parsed}px` }).run();
  }

  function moveSelectedImage(direction: -1 | 1) {
    if (!editor) return;
    const block = getImageBlock();
    if (!block) return;
    const { parent, index, node, start } = block;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= parent.childCount) return;
    const sibling = parent.child(targetIndex);
    const tr = editor.state.tr;
    let newPos = start;
    if (direction < 0) {
      const siblingStart = start - sibling.nodeSize;
      tr.replaceWith(siblingStart, start + node.nodeSize, [node, sibling]);
      newPos = siblingStart;
    } else {
      const siblingEnd = start + node.nodeSize + sibling.nodeSize;
      tr.replaceWith(start, siblingEnd, [sibling, node]);
      newPos = start + sibling.nodeSize;
    }
    tr.setSelection(NodeSelection.create(tr.doc, newPos));
    editor.view.dispatch(tr);
  }

  const insertImage = (url: string) => {
    if (!editor) return;
    const src = url.trim();
    if (!src) return;
    let width: string | null =
      IMAGE_SIZE_PRESETS.find((preset) => preset.value === imageSize)?.width ?? null;
    if (imageSize === "custom") {
      const parsed = parseInt(imageCustomWidth, 10);
      width = parsed > 0 ? String(parsed) : null;
    }
    const node = {
      type: "image",
      attrs: {
        src,
        width,
        align: imageAlign,
        marginTop: marginStyleFromInput(imageMargins.top, DEFAULT_IMAGE_MARGINS.top),
        marginRight: marginStyleFromInput(imageMargins.right, DEFAULT_IMAGE_MARGINS.right),
        marginBottom: marginStyleFromInput(imageMargins.bottom, DEFAULT_IMAGE_MARGINS.bottom),
        marginLeft: marginStyleFromInput(imageMargins.left, DEFAULT_IMAGE_MARGINS.left),
      },
    };
    if (imagePosition === "start") {
      editor.chain().focus().insertContentAt(0, node).run();
    } else if (imagePosition === "end") {
      editor.chain().focus().insertContentAt(editor.state.doc.content.size, node).run();
    } else {
      editor.chain().focus().insertContent(node).run();
    }
    setImagePickerOpen(false);
  };

  const setLink = () => {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Paste a URL", previous ?? "https://");
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  function findAncestor(names: string[]) {
    if (!editor) return null;
    const { $from } = editor.state.selection;
    for (let depth = $from.depth; depth > 0; depth--) {
      const node = $from.node(depth);
      if (names.includes(node.type.name)) {
        return { node, depth, pos: $from.before(depth) };
      }
    }
    return null;
  }

  function getTableContext() {
    if (!editor) return null;
    const cell = findAncestor(["htmlTd", "htmlTh"]);
    const row = findAncestor(["htmlTr"]);
    const table = findAncestor(["htmlTable"]);
    if (!cell || !row || !table) return null;
    const { $from } = editor.state.selection;
    const cellIndex = $from.index(row.depth);
    return { cell, row, table, cellIndex };
  }

  function collectTableRows(table: ProseMirrorNode, tablePos: number) {
    const rows: { node: ProseMirrorNode; pos: number }[] = [];
    const tableStart = tablePos + 1;
    table.forEach((child, offset) => {
      const childPos = tableStart + offset;
      if (child.type.name === "htmlTr") {
        rows.push({ node: child, pos: childPos });
        return;
      }
      if (["htmlTbody", "htmlThead", "htmlTfoot"].includes(child.type.name)) {
        let offsetInside = 0;
        child.forEach((row) => {
          if (row.type.name === "htmlTr") {
            rows.push({ node: row, pos: childPos + 1 + offsetInside });
          }
          offsetInside += row.nodeSize;
        });
      }
    });
    return rows;
  }

  function closeToolPanels() {
    setImagePickerOpen(false);
    setSpecialCharOpen(false);
    setTablePanelOpen(false);
  }

  function insertTable() {
    if (!editor) return;
    const rows = Math.min(50, Math.max(1, parseInt(tableRows, 10) || 1));
    const cols = Math.min(20, Math.max(1, parseInt(tableCols, 10) || 1));
    const bodyRows: string[] = [];
    for (let rowIndex = 0; rowIndex < rows; rowIndex++) {
      const tag = tableHeader && rowIndex === 0 ? "th" : "td";
      const cells = Array.from({ length: cols }, () => `<${tag}><p></p></${tag}>`).join("");
      bodyRows.push(`<tr>${cells}</tr>`);
    }
    const html = `<table class="rte-table"><tbody>${bodyRows.join("")}</tbody></table>`;
    editor.chain().focus().insertContent(html).run();
    setTablePanelOpen(false);
  }

  function insertTableRow(direction: "before" | "after") {
    if (!editor) return;
    const context = getTableContext();
    if (!context) return;
    const cells: ProseMirrorNode[] = [];
    context.row.node.forEach((cell) => {
      const cellType = editor.schema.nodes[cell.type.name];
      cells.push(cellType.create(null, [editor.schema.nodes.paragraph.create()]));
    });
    const newRow = editor.schema.nodes.htmlTr.create(null, cells);
    const tr = editor.state.tr;
    const insertPos =
      direction === "before" ? context.row.pos : context.row.pos + context.row.node.nodeSize;
    tr.insert(insertPos, newRow);
    tr.setSelection(TextSelection.near(tr.doc.resolve(insertPos + 3), 1));
    editor.view.dispatch(tr);
    editor.view.focus();
  }

  function deleteTableRow() {
    if (!editor) return;
    const context = getTableContext();
    if (!context) return;
    const { $from } = editor.state.selection;
    const rowParent = $from.node(context.row.depth - 1);
    const rowParentPos = context.row.depth - 1 === 0 ? 0 : $from.before(context.row.depth - 1);
    const tr = editor.state.tr;
    let selectionPos = context.row.pos;
    if (rowParent.type.name === "htmlTable") {
      if (rowParent.childCount <= 1) {
        tr.delete(context.table.pos, context.table.pos + context.table.node.nodeSize);
        selectionPos = context.table.pos;
      } else {
        tr.delete(context.row.pos, context.row.pos + context.row.node.nodeSize);
      }
    } else if (rowParent.childCount <= 1) {
      if (context.table.node.childCount <= 1) {
        tr.delete(context.table.pos, context.table.pos + context.table.node.nodeSize);
        selectionPos = context.table.pos;
      } else {
        tr.delete(rowParentPos, rowParentPos + rowParent.nodeSize);
        selectionPos = rowParentPos;
      }
    } else {
      tr.delete(context.row.pos, context.row.pos + context.row.node.nodeSize);
    }
    tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(selectionPos, tr.doc.content.size))));
    editor.view.dispatch(tr);
    editor.view.focus();
  }

  function insertTableColumn(direction: "before" | "after") {
    if (!editor) return;
    const context = getTableContext();
    if (!context) return;
    const rows = collectTableRows(context.table.node, context.table.pos);
    const insertIndex = direction === "before" ? context.cellIndex : context.cellIndex + 1;
    const tr = editor.state.tr;
    for (let rowIndex = rows.length - 1; rowIndex >= 0; rowIndex--) {
      const row = rows[rowIndex];
      const targetIndex = Math.min(insertIndex, row.node.childCount);
      let offset = 0;
      for (let cellIndex = 0; cellIndex < targetIndex; cellIndex++) {
        offset += row.node.child(cellIndex).nodeSize;
      }
      const insertPos = row.pos + 1 + offset;
      const templateIndex = Math.min(Math.max(targetIndex - 1, 0), row.node.childCount - 1);
      const templateCell = templateIndex >= 0 ? row.node.child(templateIndex) : null;
      const cellType = editor.schema.nodes[templateCell ? templateCell.type.name : "htmlTd"];
      const newCell = cellType.create(null, [editor.schema.nodes.paragraph.create()]);
      tr.insert(insertPos, newCell);
    }
    editor.view.dispatch(tr);
    editor.view.focus();
  }

  function deleteTableColumn() {
    if (!editor) return;
    const context = getTableContext();
    if (!context) return;
    const rows = collectTableRows(context.table.node, context.table.pos);
    const anyRowHasOtherCells = rows.some((row) => row.node.childCount > 1);
    const tr = editor.state.tr;
    if (!anyRowHasOtherCells) {
      tr.delete(context.table.pos, context.table.pos + context.table.node.nodeSize);
      tr.setSelection(
        TextSelection.near(tr.doc.resolve(Math.min(context.table.pos, tr.doc.content.size))),
      );
      editor.view.dispatch(tr);
      editor.view.focus();
      return;
    }
    for (let rowIndex = rows.length - 1; rowIndex >= 0; rowIndex--) {
      const row = rows[rowIndex];
      if (row.node.childCount <= 1 || context.cellIndex >= row.node.childCount) continue;
      let offset = 0;
      for (let cellIndex = 0; cellIndex < context.cellIndex; cellIndex++) {
        offset += row.node.child(cellIndex).nodeSize;
      }
      const cellPos = row.pos + 1 + offset;
      const cellSize = row.node.child(context.cellIndex).nodeSize;
      tr.delete(cellPos, cellPos + cellSize);
    }
    editor.view.dispatch(tr);
    editor.view.focus();
  }

  function toggleTableHeaderRow() {
    if (!editor) return;
    const context = getTableContext();
    if (!context) return;
    const rows = collectTableRows(context.table.node, context.table.pos);
    if (!rows.length) return;
    const firstRow = rows[0];
    const cells: ProseMirrorNode[] = [];
    firstRow.node.forEach((cell) => {
      const targetName = cell.type.name === "htmlTh" ? "htmlTd" : "htmlTh";
      cells.push(editor.schema.nodes[targetName].create(cell.attrs, cell.content, cell.marks));
    });
    const newRow = firstRow.node.type.create(firstRow.node.attrs, cells, firstRow.node.marks);
    const tr = editor.state.tr;
    tr.replaceWith(firstRow.pos, firstRow.pos + firstRow.node.nodeSize, newRow);
    editor.view.dispatch(tr);
    editor.view.focus();
  }

  function deleteTable() {
    if (!editor) return;
    const context = getTableContext();
    if (!context) return;
    const tr = editor.state.tr;
    tr.delete(context.table.pos, context.table.pos + context.table.node.nodeSize);
    tr.setSelection(
      TextSelection.near(tr.doc.resolve(Math.min(context.table.pos, tr.doc.content.size))),
    );
    editor.view.dispatch(tr);
    editor.view.focus();
  }

  function copySelection(cut: boolean) {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, "\n");
    const fallback = () => {
      if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(text).catch(() => {});
    };
    if (!text) return;
    try {
      editor.commands.focus();
      const ok = document.execCommand(cut ? "cut" : "copy");
      if (!ok) {
        fallback();
        if (cut) editor.chain().focus().deleteSelection().run();
      }
    } catch {
      fallback();
      if (cut) editor.chain().focus().deleteSelection().run();
    }
  }

  async function pasteFromClipboard(plainOnly: boolean) {
    if (!editor) return;
    try {
      if (!plainOnly && navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes("text/html")) {
            const blob = await item.getType("text/html");
            const html = await blob.text();
            editor.chain().focus().insertContent(html).run();
            return;
          }
        }
      }
      const text = await navigator.clipboard.readText();
      editor.chain().focus().insertContent(plainTextToHtml(text)).run();
    } catch {
      const text = window.prompt("Paste text here");
      if (text) editor.chain().focus().insertContent(plainTextToHtml(text)).run();
    }
  }

  function findAndReplace() {
    if (!editor) return;
    const find = window.prompt("Find");
    if (!find) return;
    const replace = window.prompt("Replace with", "");
    if (replace === null) return;
    const changes: { pos: number; node: ProseMirrorNode }[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.isText && node.text && node.text.includes(find)) {
        changes.push({ pos, node });
      }
    });
    if (!changes.length) {
      window.alert("Text not found.");
      return;
    }
    const tr = editor.state.tr;
    for (let index = changes.length - 1; index >= 0; index--) {
      const { pos, node } = changes[index];
      const nextText = (node.text ?? "").split(find).join(replace);
      if (nextText) {
        tr.replaceWith(pos, pos + node.nodeSize, editor.schema.text(nextText, node.marks));
      } else {
        tr.delete(pos, pos + node.nodeSize);
      }
    }
    editor.view.dispatch(tr);
    editor.chain().focus().run();
  }

  function openPreview(print: boolean) {
    if (!editor) return;
    const preview = window.open("", "_blank", "width=900,height=700");
    if (!preview) return;
    const previewDoc = preview.document;
    previewDoc.open();
    previewDoc.write(
      `<!doctype html><html><head><title>Preview</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:32px auto;padding:0 16px;line-height:1.6;color:#18181b}img{max-width:100%;height:auto}table{border-collapse:collapse;width:100%}th,td{border:1px solid #d4d4d8;padding:8px 12px;text-align:left;vertical-align:top}th{background:#f4f4f5}</style></head><body>${editor.getHTML()}</body></html>`,
    );
    previewDoc.close();
    preview.focus();
    if (print) window.setTimeout(() => preview.print(), 250);
  }

  function newDocument() {
    if (!editor) return;
    if (!window.confirm("Clear all content?")) return;
    editor.chain().focus().clearContent().run();
    setDraft("");
    lastSourceRef.current = "";
  }

  if (!editor) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-400">
        Loading editor…
      </div>
    );
  }

  const fileMenuItems: ToolMenuItem[] = [
    { label: "New document", onClick: newDocument },
    { label: "Preview", onClick: () => openPreview(false) },
    { label: "Print", onClick: () => openPreview(true) },
    ...(showSource
      ? [{ label: "Source code", onClick: toggleSource, separatorBefore: true } as ToolMenuItem]
      : []),
  ];

  const editMenuItems: ToolMenuItem[] = [
    {
      label: "Undo",
      shortcut: "Ctrl+Z",
      disabled: !editor.can().undo(),
      onClick: () => editor.chain().focus().undo().run(),
    },
    {
      label: "Redo",
      shortcut: "Ctrl+Y",
      disabled: !editor.can().redo(),
      onClick: () => editor.chain().focus().redo().run(),
    },
    { label: "Cut", shortcut: "Ctrl+X", onClick: () => copySelection(true), separatorBefore: true },
    { label: "Copy", shortcut: "Ctrl+C", onClick: () => copySelection(false) },
    { label: "Paste", shortcut: "Ctrl+V", onClick: () => void pasteFromClipboard(false) },
    { label: "Paste as plain text", onClick: () => void pasteFromClipboard(true) },
    {
      label: "Select all",
      shortcut: "Ctrl+A",
      onClick: () => editor.chain().focus().selectAll().run(),
      separatorBefore: true,
    },
    { label: "Find and replace", onClick: findAndReplace },
  ];

  const insertMenuItems: ToolMenuItem[] = [
    {
      label: "Image",
      active: imagePickerOpen,
      onClick: () => {
        closeToolPanels();
        setImagePickerOpen(true);
      },
    },
    {
      label: editor.isActive("link") ? "Edit link" : "Link",
      active: editor.isActive("link"),
      onClick: setLink,
    },
    {
      label: "Remove link",
      disabled: !editor.isActive("link"),
      onClick: () => editor.chain().focus().extendMarkRange("link").unsetLink().run(),
    },
    {
      label: "Table…",
      separatorBefore: true,
      active: tablePanelOpen,
      onClick: () => {
        closeToolPanels();
        setTablePanelOpen(true);
      },
    },
    {
      label: "Horizontal line",
      onClick: () => editor.chain().focus().setHorizontalRule().run(),
    },
    {
      label: "Special character",
      active: specialCharOpen,
      onClick: () => {
        closeToolPanels();
        setSpecialCharOpen(true);
      },
    },
  ];

  const formatMenuItems: ToolMenuItem[] = [
    {
      label: "Paragraph",
      active: editor.isActive("paragraph") && !editor.isActive("heading"),
      onClick: () => editor.chain().focus().setParagraph().run(),
    },
    ...([1, 2, 3, 4, 5, 6] as const).map((level) => ({
      label: `Heading ${level}`,
      active: editor.isActive("heading", { level }),
      onClick: () => editor.chain().focus().toggleHeading({ level }).run(),
    })),
    {
      label: "Bold",
      shortcut: "Ctrl+B",
      active: editor.isActive("bold"),
      separatorBefore: true,
      onClick: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      shortcut: "Ctrl+I",
      active: editor.isActive("italic"),
      onClick: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Underline",
      shortcut: "Ctrl+U",
      active: editor.isActive("underline"),
      onClick: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      label: "Strikethrough",
      active: editor.isActive("strike"),
      onClick: () => editor.chain().focus().toggleStrike().run(),
    },
    {
      label: "Inline code",
      active: editor.isActive("code"),
      onClick: () => editor.chain().focus().toggleCode().run(),
    },
    {
      label: "Superscript",
      active: editor.isActive("superscript"),
      onClick: () => editor.chain().focus().toggleMark("superscript").run(),
    },
    {
      label: "Subscript",
      active: editor.isActive("subscript"),
      onClick: () => editor.chain().focus().toggleMark("subscript").run(),
    },
    {
      label: "Bullet list",
      active: editor.isActive("bulletList"),
      separatorBefore: true,
      onClick: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      active: editor.isActive("orderedList"),
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Blockquote",
      active: editor.isActive("blockquote"),
      onClick: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Align left",
      active: editor.isActive({ textAlign: "left" }),
      separatorBefore: true,
      onClick: () => editor.chain().focus().setTextAlign("left").run(),
    },
    {
      label: "Align center",
      active: editor.isActive({ textAlign: "center" }),
      onClick: () => editor.chain().focus().setTextAlign("center").run(),
    },
    {
      label: "Align right",
      active: editor.isActive({ textAlign: "right" }),
      onClick: () => editor.chain().focus().setTextAlign("right").run(),
    },
    {
      label: "Justify",
      active: editor.isActive({ textAlign: "justify" }),
      onClick: () => editor.chain().focus().setTextAlign("justify").run(),
    },
    {
      label: "Clear formatting",
      separatorBefore: true,
      onClick: () => editor.chain().focus().clearNodes().unsetAllMarks().run(),
    },
  ];

  const tableMenuItems: ToolMenuItem[] = [
    {
      label: "Insert table…",
      active: tablePanelOpen,
      onClick: () => {
        closeToolPanels();
        setTablePanelOpen(true);
      },
    },
    {
      label: "Insert row above",
      separatorBefore: true,
      onClick: () => insertTableRow("before"),
    },
    { label: "Insert row below", onClick: () => insertTableRow("after") },
    { label: "Delete row", onClick: deleteTableRow },
    { label: "Insert column left", separatorBefore: true, onClick: () => insertTableColumn("before") },
    { label: "Insert column right", onClick: () => insertTableColumn("after") },
    { label: "Delete column", onClick: deleteTableColumn },
    {
      label: "Toggle header row",
      separatorBefore: true,
      onClick: toggleTableHeaderRow,
    },
    { label: "Delete table", onClick: deleteTable },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-300 bg-white">
      {showSource && sourceMode ? (
        <div className="p-2">
          <div className="flex items-center justify-between mb-2 border-b border-zinc-200 bg-zinc-50 px-1.5 py-1">
            <p className="text-xs text-zinc-500">Editing HTML source</p>
            <button
              type="button"
              onClick={toggleSource}
              className="rounded-md px-2 py-1 text-[11px] font-medium text-zinc-600 ring-1 ring-inset ring-zinc-300 hover:bg-zinc-100"
            >
              Visual Editor
            </button>
          </div>
          <textarea
            value={draft}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              lastSourceRef.current = next;
              lastEmittedRef.current = next;
              onChange(next);
            }}
            rows={Math.max(6, Math.round(minHeight / 20))}
            className="w-full resize-y rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs leading-relaxed text-zinc-900 focus:border-zinc-500 focus:outline-none"
            spellCheck="false"
          />
          <p className="mt-1 text-[11px] text-zinc-400">
            Editing HTML source. Click &quot;Visual Editor&quot; above to switch back.
          </p>
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center gap-0.5 border-b border-zinc-200 bg-zinc-100/70 px-1.5 py-1">
            <span className="px-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
              Tools
            </span>
            <ToolMenu id="file" label="File" items={fileMenuItems} openMenu={openMenu} setOpenMenu={setOpenMenu} />
            <ToolMenu id="edit" label="Edit" items={editMenuItems} openMenu={openMenu} setOpenMenu={setOpenMenu} />
            <ToolMenu id="insert" label="Insert" items={insertMenuItems} openMenu={openMenu} setOpenMenu={setOpenMenu} />
            <ToolMenu id="format" label="Format" items={formatMenuItems} openMenu={openMenu} setOpenMenu={setOpenMenu} />
            <ToolMenu id="table" label="Table" items={tableMenuItems} openMenu={openMenu} setOpenMenu={setOpenMenu} />
          </div>
          <div className="flex flex-wrap items-center gap-0.5 border-b border-zinc-200 bg-zinc-50 px-1.5 py-1">
            <ToolButton label="↶" title="Undo" onClick={() => editor.chain().focus().undo().run()} />
            <ToolButton label="↷" title="Redo" onClick={() => editor.chain().focus().redo().run()} />
            <ToolDivider />
            <ToolButton
              label={<span className="font-bold">B</span>}
              title="Bold"
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            />
            <ToolButton
              label={<span className="italic">I</span>}
              title="Italic"
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            />
            <ToolButton
              label={<span className="underline">U</span>}
              title="Underline"
              active={editor.isActive("underline")}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            />
            <ToolButton
              label={<span className="line-through">S</span>}
              title="Strikethrough"
              active={editor.isActive("strike")}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            />
            <ToolButton
              label="<>"
              title="Inline code"
              active={editor.isActive("code")}
              onClick={() => editor.chain().focus().toggleCode().run()}
            />
            <ToolDivider />
            <ToolButton
              label="H2"
              title="Heading 2"
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            />
            <ToolButton
              label="H3"
              title="Heading 3"
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            />
            <ToolButton
              label="H4"
              title="Heading 4"
              active={editor.isActive("heading", { level: 4 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
            />
            <ToolDivider />
            <ToolButton
              label="•₊"
              title="Bullet list"
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            />
            <ToolButton
              label="1."
              title="Numbered list"
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            />
            <ToolButton
              label="❝"
              title="Quote"
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            />
            <ToolDivider />
            <ToolButton
              label="L"
              title="Align left"
              active={editor.isActive({ textAlign: "left" })}
              onClick={() => editor.chain().focus().setTextAlign("left").run()}
            />
            <ToolButton
              label="C"
              title="Align center"
              active={editor.isActive({ textAlign: "center" })}
              onClick={() => editor.chain().focus().setTextAlign("center").run()}
            />
            <ToolButton
              label="R"
              title="Align right"
              active={editor.isActive({ textAlign: "right" })}
              onClick={() => editor.chain().focus().setTextAlign("right").run()}
            />
            <ToolDivider />
            <ToolButton
              label="🔗"
              title="Add link"
              active={editor.isActive("link")}
              onClick={setLink}
            />
            <ToolButton
              label="⛓✕"
              title="Remove link"
              disabled={!editor.isActive("link")}
              onClick={() => editor.chain().focus().unsetLink().run()}
            />
            <ToolButton
              label={<span className="px-1 text-[11px]">Image</span>}
              title="Insert image"
              active={imagePickerOpen}
              onClick={() => {
                const next = !imagePickerOpen;
                closeToolPanels();
                setImagePickerOpen(next);
              }}
            />
            <label
              title="Text color"
              aria-label="Text color"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white"
            >
              <input
                type="color"
                value={editor.getAttributes("textStyle").color ?? "#18181b"}
                onInput={(e) => editor.chain().focus().setColor(e.currentTarget.value).run()}
                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
            <ToolButton
              label="T̸"
              title="Clear formatting"
              onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
            />
            {showSource && (
              <>
                <ToolDivider />
                <button
                  type="button"
                  onClick={toggleSource}
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-zinc-600 ring-1 ring-inset ring-zinc-300 hover:bg-zinc-100"
                >
                  {"</>"} Source
                </button>
              </>
            )}
          </div>
          {selectedImage && (
            <div className="flex flex-wrap items-end gap-3 border-b border-zinc-200 bg-amber-50/60 px-3 py-2">
              <span className="pb-1.5 text-xs font-medium text-zinc-700">Selected image</span>
              <div>
                <label htmlFor="rte-selected-image-size" className="block text-[11px] font-medium text-zinc-600">
                  Size
                </label>
                <select
                  id="rte-selected-image-size"
                  value={selectedImageSize}
                  onChange={(e) => updateSelectedSize(e.target.value)}
                  className="mt-1 rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                >
                  {IMAGE_SIZE_PRESETS.map((preset) => (
                    <option key={preset.value} value={preset.value}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              {selectedImageSize === "custom" && (
                <div>
                  <label htmlFor="rte-selected-image-width" className="block text-[11px] font-medium text-zinc-600">
                    Width
                  </label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      id="rte-selected-image-width"
                      type="number"
                      min={1}
                      value={selectedImageCustomWidth}
                      onChange={(e) => updateSelectedCustomWidth(e.target.value)}
                      className="w-24 rounded-md border border-zinc-300 px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                    />
                    <span className="text-[11px] text-zinc-500">px</span>
                  </div>
                </div>
              )}
              <div>
                <span className="block text-[11px] font-medium text-zinc-600">Alignment</span>
                <div className="mt-1 flex gap-1">
                  {(["left", "center", "right"] as const).map((align) => (
                    <button
                      key={align}
                      type="button"
                      aria-pressed={selectedImage.align === align}
                      onClick={() => updateSelectedAlign(align)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                        selectedImage.align === align
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {align}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-zinc-600">Margin (px)</span>
                <div className="mt-1 flex gap-1.5">
                  {IMAGE_MARGIN_SIDES.map(({ side, label }) => (
                    <label key={side} className="flex flex-col gap-0.5 text-[10px] text-zinc-500">
                      {label}
                      <input
                        type="number"
                        min={0}
                        value={selectedImageMargins[side]}
                        onChange={(e) => updateSelectedMargin(side, e.target.value)}
                        aria-label={`Image margin ${side}`}
                        className="w-14 rounded-md border border-zinc-300 px-1.5 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-zinc-600">Move</span>
                <div className="mt-1 flex gap-1">
                  <button
                    type="button"
                    disabled={!selectedImage.canMoveUp}
                    onClick={() => moveSelectedImage(-1)}
                    className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ↑ Move up
                  </button>
                  <button
                    type="button"
                    disabled={!selectedImage.canMoveDown}
                    onClick={() => moveSelectedImage(1)}
                    className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ↓ Move down
                  </button>
                </div>
              </div>
            </div>
          )}
          {specialCharOpen && (
            <div className="border-b border-zinc-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-700">Insert special character</p>
                <button
                  type="button"
                  onClick={() => setSpecialCharOpen(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800"
                >
                  Close
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {SPECIAL_CHARACTERS.map((character, index) => (
                  <button
                    key={`${character}-${index}`}
                    type="button"
                    onClick={() => {
                      editor.chain().focus().insertContent(character).run();
                      setSpecialCharOpen(false);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-sm text-zinc-700 hover:bg-zinc-100"
                  >
                    {character}
                  </button>
                ))}
              </div>
            </div>
          )}
          {tablePanelOpen && (
            <div className="border-b border-zinc-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-700">Insert table</p>
                <button
                  type="button"
                  onClick={() => setTablePanelOpen(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800"
                >
                  Close
                </button>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-[11px] text-zinc-600">
                  Rows
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={tableRows}
                    onChange={(e) => setTableRows(e.target.value)}
                    className="mt-1 block w-20 rounded-md border border-zinc-300 px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                  />
                </label>
                <label className="text-[11px] text-zinc-600">
                  Columns
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={tableCols}
                    onChange={(e) => setTableCols(e.target.value)}
                    className="mt-1 block w-20 rounded-md border border-zinc-300 px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                  />
                </label>
                <label className="flex items-center gap-1.5 pb-1.5 text-xs text-zinc-700">
                  <input
                    type="checkbox"
                    checked={tableHeader}
                    onChange={(e) => setTableHeader(e.target.checked)}
                  />
                  Header row
                </label>
                <button
                  type="button"
                  onClick={insertTable}
                  className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700"
                >
                  Insert table
                </button>
              </div>
              <p className="mt-2 text-[11px] text-zinc-400">
                Click inside a table cell to add or remove rows and columns from the Table menu.
              </p>
            </div>
          )}
          {imagePickerOpen && (
            <div className="border-b border-zinc-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-700">Insert image</p>
                <button
                  type="button"
                  onClick={() => setImagePickerOpen(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800"
                >
                  Close
                </button>
              </div>
              <div className="mb-3 grid gap-3 border-b border-zinc-200 pb-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-700" htmlFor="rte-image-size">
                    Image size
                  </label>
                  <select
                    id="rte-image-size"
                    value={imageSize}
                    onChange={(e) => setImageSize(e.target.value)}
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                  >
                    {IMAGE_SIZE_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  {imageSize === "custom" && (
                    <div className="mt-1 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        value={imageCustomWidth}
                        onChange={(e) => setImageCustomWidth(e.target.value)}
                        placeholder="Width"
                        aria-label="Custom image width in pixels"
                        className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-500">px</span>
                    </div>
                  )}
                </div>
                <div>
                  <span className="block text-xs font-medium text-zinc-700">Alignment</span>
                  <div className="mt-1 flex gap-1">
                    {(["left", "center", "right"] as const).map((align) => (
                      <button
                        key={align}
                        type="button"
                        aria-pressed={imageAlign === align}
                        onClick={() => setImageAlign(align)}
                        className={`flex-1 rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                          imageAlign === align
                            ? "border-zinc-900 bg-zinc-900 text-white"
                            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {align}
                      </button>
                    ))}
                  </div>
                  <label className="mt-2 block text-xs font-medium text-zinc-700" htmlFor="rte-image-position">
                    Place image
                  </label>
                  <select
                    id="rte-image-position"
                    value={imagePosition}
                    onChange={(e) => setImagePosition(e.target.value as ImagePosition)}
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                  >
                    <option value="cursor">At the cursor</option>
                    <option value="start">At the start of the content</option>
                    <option value="end">At the end of the content</option>
                  </select>
                </div>
              </div>
              <div className="mb-3 border-b border-zinc-200 pb-3">
                <span className="block text-xs font-medium text-zinc-700">Margin (px)</span>
                <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {IMAGE_MARGIN_SIDES.map(({ side, label }) => (
                    <label key={side} className="block text-[11px] text-zinc-600">
                      {label}
                      <input
                        type="number"
                        min={0}
                        value={imageMargins[side]}
                        onChange={(e) =>
                          setImageMargins((current) => ({ ...current, [side]: e.target.value }))
                        }
                        aria-label={`Image margin ${side}`}
                        className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-1.5 text-xs text-zinc-800 focus:border-zinc-500 focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>
              <MediaLibraryPicker
                value=""
                onChange={insertImage}
                label="Pick an image from the gallery, or upload a new one"
              />
              <p className="mt-2 text-[11px] text-zinc-400">
                After insert, click the image to resize, align, add margins, or move it.
              </p>
            </div>
          )}
          <div className="rte-content" style={{ minHeight, color: textColor || undefined }}>
            <EditorContent editor={editor} />
          </div>
        </div>
      )}
    </div>
  );
}