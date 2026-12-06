import { revalidatePath } from "next/cache";

function geoPathRoots(slug: string): string[] {
  return [`/g/${slug}`, `/(site)/g/${slug}`];
}

export function revalidateGeoCategoryPages(slugs: string | string[]): void {
  const normalized = (Array.isArray(slugs) ? slugs : [slugs])
    .map((slug) => slug.trim().replace(/^\/+|\/+$/g, ""))
    .filter(Boolean);

  for (const slug of new Set(normalized)) {
    for (const root of geoPathRoots(slug)) {
      revalidatePath(root, "page");
      revalidatePath(`${root}/[region]`, "page");
      revalidatePath(`${root}/[region]/page/[pageNum]`, "page");
    }
  }
}

export function revalidateAllGeoPages(): void {
  for (const root of ["/g/[category]", "/(site)/g/[category]"]) {
    revalidatePath(root, "page");
    revalidatePath(`${root}/[region]`, "page");
    revalidatePath(`${root}/[region]/page/[pageNum]`, "page");
  }
}

export function revalidateGeoRegionPages(): void {
  for (const root of ["/g/[category]/[region]", "/(site)/g/[category]/[region]"]) {
    revalidatePath(root, "page");
    revalidatePath(`${root}/page/[pageNum]`, "page");
  }
}
