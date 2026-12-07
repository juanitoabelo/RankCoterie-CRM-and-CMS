import { describe, expect, it } from "vitest";
import { parseUrlRedirectImport, summarizeUrlRedirectImport } from "./url-redirect-import";

const header = ["Source Path", "Destination", "Status Code", "Note", "Active"];

function parse(rows: string[][], opts?: Partial<{ updateExisting: boolean; existingSources: Set<string> }>) {
  return parseUrlRedirectImport([header, ...rows], {
    updateExisting: opts?.updateExisting ?? true,
    existingSources: opts?.existingSources ?? new Set(),
  });
}

describe("parseUrlRedirectImport", () => {
  it("parses a valid row with defaults", () => {
    const result = parse([["/old/", "/new/"]]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      sourcePath: "/old",
      destination: "/new/",
      action: "create",
      errors: [],
    });
    expect(result.rows[0].values).toMatchObject({
      statusCode: 301,
      isActive: true,
      statusProvided: false,
      noteProvided: false,
      activeProvided: false,
    });
  });

  it("accepts legacy header aliases", () => {
    const result = parseUrlRedirectImport(
      [
        ["Old URL", "To", "Type", "Enabled"],
        ["/legacy/", "https://example.com/x", "temporary", "no"],
      ],
      { updateExisting: true, existingSources: new Set() },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0].values).toMatchObject({ statusCode: 302, isActive: false });
    expect(result.rows[0].values.activeProvided).toBe(true);
  });

  it("normalizes source paths and validates destinations", () => {
    const result = parse([
      ["/old.html", "https://example.com/ok"],
      ["/bad/", "not-a-path"],
      ["/self/", "/self/"],
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0].sourcePath).toBe("/old");
    expect(result.rows[0].errors).toEqual([]);
    expect(result.rows[1].errors.join(" ")).toContain("Destination must be a safe internal path");
    expect(result.rows[2].errors.join(" ")).toContain("cannot be the same path");
  });

  it("flags duplicate sources within the file", () => {
    const result = parse([
      ["/dup/", "/a/"],
      ["/dup", "/b/"],
    ]);
    if (!result.ok) throw new Error(result.error);
    expect(result.rows[1].errors.join(" ")).toContain("Duplicate source");
  });

  it("marks existing sources as update or skip", () => {
    const rows = [["/exists/", "/new/"]];
    const update = parse(rows, { existingSources: new Set(["/exists"]), updateExisting: true });
    const skip = parse(rows, { existingSources: new Set(["/exists"]), updateExisting: false });
    if (!update.ok || !skip.ok) throw new Error("parse failed");
    expect(update.rows[0].action).toBe("update");
    expect(skip.rows[0].action).toBe("skip");
  });

  it("rejects invalid status codes and active values", () => {
    const result = parse([["/x/", "/y/", "999", "", "maybe"]]);
    if (!result.ok) throw new Error(result.error);
    expect(result.rows[0].errors.join(" ")).toContain("Status Code");
    expect(result.rows[0].errors.join(" ")).toContain("Active");
  });

  it("requires the source and destination columns", () => {
    const result = parseUrlRedirectImport([["Note"], ["x"]], {
      updateExisting: true,
      existingSources: new Set(),
    });
    expect(result.ok).toBe(false);
  });

  it("summarizes rows", () => {
    const result = parse([
      ["/a/", "/1/"],
      ["/b/", "/2/"],
      ["/bad/", "nope"],
    ]);
    if (!result.ok) throw new Error(result.error);
    expect(summarizeUrlRedirectImport(result.rows)).toMatchObject({
      total: 3,
      create: 2,
      error: 1,
    });
  });
});
