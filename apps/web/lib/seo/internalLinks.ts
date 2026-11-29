export type GeoInternalLink = {
  phrase: string;
  url: string;
};

export type GeoInternalLinkOptions = {
  maxLinks?: number;
  className?: string;
};

export type GeoInternalLinkInput = {
  categoryTitle: string;
  categorySlug: string;
  regionName: string;
  regionSlug: string;
  stateName?: string | null;
  stateRegionSlug?: string | null;
  siblingRegions?: Array<{ name: string; slug: string }>;
  listings?: Array<{ title: string; slug: string }>;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isInternalUrl(url: string): boolean {
  return /^\/(?!\/)/.test(url);
}

function regionPath(categorySlug: string, regionSlug: string): string {
  return `/g/${categorySlug}/${regionSlug}/`;
}

export function injectInternalLinks(
  html: string,
  links: GeoInternalLink[],
  options: GeoInternalLinkOptions = {},
): string {
  const maxLinks = Math.max(0, options.maxLinks ?? 6);
  const classAttribute = options.className?.trim()
    ? ` class="${escapeHtmlAttribute(options.className.trim())}"`
    : "";
  const usableLinks = links
    .filter((link) => link.phrase?.trim() && isInternalUrl(link.url))
    .map((link) => ({ phrase: link.phrase.trim(), url: link.url }));
  let inserted = 0;

  return html
    .split(/(<a\b[^>]*>[\s\S]*?<\/a\s*>)/gi)
    .map((part) => {
      if (/^<a\b/i.test(part)) return part;

      return part
        .split(/(<[^>]+>)/g)
        .map((chunk) => {
          if (inserted >= maxLinks || chunk.startsWith("<")) return chunk;
          let work = chunk;
          const placeholders: string[] = [];

          for (const link of usableLinks) {
            if (inserted >= maxLinks) break;
            const pattern = new RegExp(`\\b${escapeRegExp(link.phrase)}\\b`, "i");
            if (!pattern.test(work)) continue;
            const token = `\u0000GEOLINK${placeholders.length}\u0000`;
            work = work.replace(pattern, (match) => {
              placeholders.push(
                `<a href="${escapeHtmlAttribute(link.url)}"${classAttribute}>${match}</a>`,
              );
              return token;
            });
            inserted += 1;
          }

          return placeholders.length
            ? work.replace(/\u0000GEOLINK(\d+)\u0000/g, (_, index) => placeholders[Number(index)])
            : work;
        })
        .join("");
    })
    .join("");
}

export function buildGeoInternalLinks(input: GeoInternalLinkInput): GeoInternalLink[] {
  const links: GeoInternalLink[] = [];
  const seen = new Set<string>();
  const regionName = input.regionName.trim();
  const regionNameKey = regionName.toLowerCase();

  function add(phrase: string | null | undefined, url: string): void {
    const cleanPhrase = phrase?.trim();
    if (!cleanPhrase || !isInternalUrl(url)) return;
    if (cleanPhrase.toLowerCase() === regionNameKey) return;
    const key = `${cleanPhrase.toLowerCase()}|${url}`;
    if (seen.has(key)) return;
    seen.add(key);
    links.push({ phrase: cleanPhrase, url });
  }

  if (input.stateName && input.stateRegionSlug) {
    add(input.stateName, regionPath(input.categorySlug, input.stateRegionSlug));
  }

  for (const region of input.siblingRegions ?? []) {
    if (region.slug === input.regionSlug) continue;
    add(region.name, regionPath(input.categorySlug, region.slug));
  }

  for (const listing of input.listings ?? []) {
    add(listing.title, `/listing/${listing.slug}/`);
  }

  add(input.categoryTitle, `/g/${input.categorySlug}/`);
  return links;
}
