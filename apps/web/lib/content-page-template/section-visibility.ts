/**
 * SubTopic linked-section visibility.
 *
 * Stored in `ContentTemplate.displaySections`.
 *
 * Current format:
 *   { "hiddenSectionIds": ["sectionId", ...] }
 * Every linked Section is shown unless its id is in the hidden list.
 *
 * Legacy format: boolean[] indexed by linked Section order. An all-false
 * array meant "no filter" and showed every linked Section. Legacy values are
 * still read so old rows keep working.
 */

export interface HiddenSectionsValue {
  hiddenSectionIds: string[];
}

type RawValue = unknown;

function unwrap(value: RawValue): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parseValue(
  value: RawValue,
): { kind: "hidden"; ids: string[] } | { kind: "legacy"; flags: boolean[] } | null {
  const raw = unwrap(value);
  if (Array.isArray(raw)) {
    return { kind: "legacy", flags: raw.map((item) => Boolean(item)) };
  }
  if (raw && typeof raw === "object") {
    const hidden = (raw as { hiddenSectionIds?: unknown }).hiddenSectionIds;
    if (Array.isArray(hidden)) {
      return { kind: "hidden", ids: hidden.filter((id): id is string => typeof id === "string") };
    }
    return { kind: "hidden", ids: [] };
  }
  return null;
}

/** Visible section ids in the given order. Legacy data keeps working. */
export function visibleSectionIds(value: RawValue, orderedSectionIds: string[]): string[] {
  const parsed = parseValue(value);
  if (!parsed) return orderedSectionIds;
  if (parsed.kind === "hidden") {
    const hidden = new Set(parsed.ids);
    return orderedSectionIds.filter((id) => !hidden.has(id));
  }
  // Legacy boolean array. All-false meant "show all".
  if (!parsed.flags.some(Boolean)) return orderedSectionIds;
  return orderedSectionIds.filter((_, index) => Boolean(parsed.flags[index]));
}

/** Hidden section ids for the given ordered linked section ids. */
export function hiddenSectionIds(value: RawValue, orderedSectionIds: string[]): string[] {
  const visible = new Set(visibleSectionIds(value, orderedSectionIds));
  return orderedSectionIds.filter((id) => !visible.has(id));
}

/** Build the stored JSON value from hidden ids. */
export function serializeHiddenSectionIds(hidden: Iterable<string>): string {
  const value: HiddenSectionsValue = { hiddenSectionIds: Array.from(new Set(hidden)) };
  return JSON.stringify(value);
}
