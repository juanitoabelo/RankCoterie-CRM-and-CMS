// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";

vi.mock("@/modules/content", () => ({
  getArticleCreateData: vi.fn().mockResolvedValue({
    categories: [{ id: "cat-1", slug: "news", title: "News" }],
  }),
}));

vi.mock("@/app/(admin)/admin/articles/actions", () => ({
  createArticle: vi.fn(),
  updateArticle: vi.fn(),
}));

vi.mock("@/components/admin/page-builder/RichTextEditor", () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea
      aria-label="Article body"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

vi.mock("@/components/admin/custom-fields/CustomFieldsEditor", () => ({
  default: () => null,
}));

import ArticlesAdminPage from "@/app/(admin)/admin/articles/page";

let container: HTMLDivElement;
let root: Root;

afterEach(async () => {
  if (root) {
    await act(async () => root.unmount());
  }
  container?.remove();
});

describe("new article page", () => {
  it("shows the top navigation buttons and hides the article list", async () => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    const page = await ArticlesAdminPage();
    await act(async () => root.render(page));

    const links = [...container.querySelectorAll("a")].map((a) => ({
      text: a.textContent?.trim(),
      href: a.getAttribute("href"),
    }));
    expect(links).toContainEqual({
      text: "View List of Articles",
      href: "/admin/articles/list",
    });
    expect(links).toContainEqual({
      text: "Create New Article",
      href: "/admin/articles",
    });
    expect(container.querySelector("table")).toBeNull();
  });

  it("shows the same fields as the article edit page", async () => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    const page = await ArticlesAdminPage();
    await act(async () => root.render(page));

    const form = [...container.querySelectorAll("form")].find((f) =>
      f.querySelector('[name="title"]'),
    );
    expect(form).toBeTruthy();

    // Core article fields.
    expect(form?.querySelector('[name="title"]')).toHaveProperty("required", true);
    expect(form?.querySelector('[name="slug"]')).toBeTruthy();
    const categoryOption = [...(form?.querySelectorAll('label') ?? [])].find((label) =>
      label.textContent?.includes("News"),
    );
    expect(categoryOption).toBeTruthy();
    expect(categoryOption?.querySelector('input[type="checkbox"]')).toBeTruthy();
    expect(form?.querySelector('[name="body"]')).toBeTruthy();

    // Featured image block.
    expect(form?.querySelector('[name="featuredImageAssetId"]')).toBeTruthy();
    expect(form?.textContent).toContain("Featured image");
    expect(form?.textContent).toContain("1200 × 630 px");
    expect(form?.querySelector('input[type="file"][accept*="image/jpeg"]')).toBeTruthy();

    // SEO section and save button.
    expect(form?.textContent).toContain("SEO & Social");
    const submit = [...(form?.querySelectorAll('button[type="submit"]') ?? [])].find((b) =>
      b.textContent?.includes("Create article"),
    );
    expect(submit).toBeTruthy();
  });
});
