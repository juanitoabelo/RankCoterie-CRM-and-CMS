import { describe, expect, it } from "vitest";
import { sanitizeRegionContent } from "./region-content-sanitizer.server";

describe("sanitizeRegionContent", () => {
  it("preserves allowed markup and relative asset URLs", () => {
    expect(sanitizeRegionContent('<p class="lead"><a href="/about" title="About">About</a><img src="/api/assets/asset-1/" alt="Logo" loading="lazy"></p>'))
      .toBe('<p class="lead"><a href="/about" title="About">About</a><img src="/api/assets/asset-1/" alt="Logo" loading="lazy" /></p>');
  });

  it("removes entity-encoded and control-whitespace unsafe URL schemes", () => {
    const unsafe = '<a href="java&#x09;script:alert(1)">Encoded</a><a href="java\nscript:alert(1)">Whitespace</a><img src="data:image/svg+xml,blocked" alt="bad">';
    const sanitized = sanitizeRegionContent(unsafe);

    expect(sanitized).not.toMatch(/javascript:|data:/i);
    expect(sanitized).toContain("Encoded");
    expect(sanitized).toContain("Whitespace");
  });
});