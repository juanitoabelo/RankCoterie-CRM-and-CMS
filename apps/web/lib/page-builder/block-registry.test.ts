import { describe, expect, it } from "vitest";
import {
  BLOCK_DEFINITIONS,
  GENERIC_BLOCK_DEFINITIONS,
  SHARED_BLOCK_TYPES,
  type BlockType,
} from "./types";
import { SHARED_RENDERERS } from "@/components/admin/page-builder/shared-blocks/renderers";
import { SHARED_EDITORS } from "@/components/admin/page-builder/shared-blocks/editors";

/**
 * Guard: a block may only appear in a palette when the builder can render and
 * edit it. These tests fail when a definition, renderer or editor drifts apart.
 */

const ALL_TYPES = new Set<string>(BLOCK_DEFINITIONS.map((d) => d.type));

// Core types rendered by the page builder's own RENDERERS map.
const CORE_RENDERED: BlockType[] = [
  "row",
  "section",
  "hero",
  "text",
  "image",
  "cta",
  "features",
  "button",
  "embed",
  "faq",
  "testimonial",
  "spacer",
  "divider",
  "heading",
  "list",
  "iconList",
  "googleMap",
  "video",
  "slider",
  "blogArticleSlider",
  "productSlider",
  "listingSlider",
  "companySlider",
  "geoCategorySlider",
  "sectionSlider",
  "topicSubTopicSlider",
  "imageSlider",
  "videoSlider",
  "contentGrid",
  "productGrid",
  "blogPostGrid",
  "listingApplyForm",
];

describe("block registry coverage", () => {
  it("every generic palette block has a renderer", () => {
    const missing = GENERIC_BLOCK_DEFINITIONS.map((d) => d.type).filter(
      (type) => !CORE_RENDERED.includes(type) && !(type in SHARED_RENDERERS),
    );
    expect(missing).toEqual([]);
  });

  it("every shared block type has a renderer", () => {
    const missing = SHARED_BLOCK_TYPES.filter((type) => !(type in SHARED_RENDERERS));
    expect(missing).toEqual([]);
  });

  it("every shared block type has an editor", () => {
    const missing = SHARED_BLOCK_TYPES.filter((type) => !(type in SHARED_EDITORS));
    expect(missing).toEqual([]);
  });

  it("every shared renderer key is a real block type", () => {
    const invalid = Object.keys(SHARED_RENDERERS).filter((key) => !ALL_TYPES.has(key));
    expect(invalid).toEqual([]);
  });

  it("every shared editor key is a real block type", () => {
    const invalid = Object.keys(SHARED_EDITORS).filter((key) => !ALL_TYPES.has(key));
    expect(invalid).toEqual([]);
  });

  it("blog-only blocks stay out of the generic palettes", () => {
    const generic = new Set(GENERIC_BLOCK_DEFINITIONS.map((d) => d.type));
    expect(generic.has("blogSidebar" as BlockType)).toBe(false);
    expect(generic.has("articleContent" as BlockType)).toBe(false);
    expect(generic.has("articleHero" as BlockType)).toBe(false);
  });
});
