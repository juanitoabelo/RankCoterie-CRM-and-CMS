// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { HTML_BLOCK_EXTENSIONS } from "./htmlBlocks";

function createEditor(content: string) {
  return new Editor({
    extensions: [StarterKit, ...HTML_BLOCK_EXTENSIONS],
    content,
  });
}

describe("htmlBlocks extensions", () => {
  let editor: Editor | null = null;

  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  it("keeps div wrappers and their class/id through a getHTML round-trip", () => {
    editor = createEditor('<div class="grid" id="layout"><p>Hello</p></div>');

    const html = editor.getHTML();
    expect(html).toContain('<div class="grid" id="layout">');
    expect(html).toContain("<p>Hello</p>");
    expect(html).toContain("</div>");
  });

  it("preserves class/id on block nodes like paragraphs and headings", () => {
    editor = createEditor('<p class="lead">Intro</p><h2 id="section">Heading</h2>');

    const html = editor.getHTML();
    expect(html).toContain('<p class="lead">Intro</p>');
    expect(html).toContain('<h2 id="section">Heading</h2>');
  });

  it("keeps table/section/figure structure and safe style attributes", () => {
    editor = createEditor('<section class="wrap"><table style="width: 100%"><thead><tr><th colspan="2">A</th></tr></thead><tbody><tr><td>B</td></tr></tbody></table><figure><figcaption>Cap</figcaption></figure></section>');

    const html = editor.getHTML();
    expect(html).toContain('<section class="wrap">');
    expect(html).toContain('<table style="width: 100%');
    expect(html).toContain('<th colspan="2">');
    expect(html).toContain('>A<');
    expect(html).toContain('<td>');
    expect(html).toContain('>B<');
    expect(html).toContain('<figure>');
    expect(html).toContain('<figcaption>Cap</figcaption>');
  });
});
