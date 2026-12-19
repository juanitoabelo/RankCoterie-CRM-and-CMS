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
import { NodeSelection } from "@tiptap/pm/state";
import { HTML_BLOCK_EXTENSIONS } from "./extensions/htmlBlocks";
import { Image } from "./extensions/image";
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
        heading: { levels: [2, 3, 4] },
      }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true, defaultProtocol: "https" }),
      Image,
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

  if (!editor) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-400">
        Loading editor…
      </div>
    );
  }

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
            Editing HTML source. Click "Visual Editor" above to switch back.
          </p>
        </div>
      ) : (
        <div>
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
              onClick={() => setImagePickerOpen((open) => !open)}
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