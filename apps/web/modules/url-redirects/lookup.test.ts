import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, update } = vi.hoisted(() => ({
  findMany: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/modules/shared", () => ({
  prisma: { urlRedirect: { findMany, update } },
}));

import {
  invalidateUrlRedirectCache,
  resolveUrlRedirect,
} from "./lookup";

function rows(...entries: Array<{ sourcePath: string; destination: string }>) {
  return entries.map((entry, index) => ({
    id: `r${index}`,
    statusCode: 301,
    ...entry,
  }));
}

describe("resolveUrlRedirect", () => {
  beforeEach(() => {
    invalidateUrlRedirectCache();
    findMany.mockReset();
    update.mockReset();
  });

  it("returns null when nothing matches", async () => {
    findMany.mockResolvedValue(rows({ sourcePath: "/a/", destination: "/b/" }));
    expect(await resolveUrlRedirect("/missing/")).toBeNull();
  });

  it("matches normalized sources (trailing slash, extension)", async () => {
    findMany.mockResolvedValue(
      rows({ sourcePath: "/old-slug/", destination: "/new-slug/" }),
    );
    const result = await resolveUrlRedirect("/old-slug");
    expect(result?.destination).toBe("/new-slug/");
  });

  it("never redirects admin paths", async () => {
    findMany.mockResolvedValue(rows({ sourcePath: "/admin/x", destination: "/y/" }));
    expect(await resolveUrlRedirect("/admin/x")).toBeNull();
  });

  it("ignores self-referencing redirects (loop guard)", async () => {
    findMany.mockResolvedValue(rows({ sourcePath: "/same/", destination: "/same" }));
    expect(await resolveUrlRedirect("/same/")).toBeNull();
  });

  it("allows external destinations", async () => {
    findMany.mockResolvedValue(
      rows({ sourcePath: "/leave/", destination: "https://example.com/new" }),
    );
    const result = await resolveUrlRedirect("/leave/");
    expect(result?.destination).toBe("https://example.com/new");
  });

  it("loads the map once and serves subsequent lookups from cache", async () => {
    findMany.mockResolvedValue(rows({ sourcePath: "/old/", destination: "/new/" }));
    await resolveUrlRedirect("/old/");
    await resolveUrlRedirect("/old/");
    expect(findMany).toHaveBeenCalledTimes(1);
  });
});
