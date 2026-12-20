import { prisma, TENANT_ID } from "@/modules/shared";
import { DEFAULT_THEME_SETTINGS, type ThemeSettings } from "@/lib/theme-settings";
import { paletteToThemeColors } from "@/lib/theme-colors";
import PageCreateEditor from "./PageCreateEditor";

export const revalidate = 0;

const secondaryLinkCls =
  "inline-flex shrink-0 items-center rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50";
const primaryLinkCls =
  "inline-flex shrink-0 items-center rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800";

export default async function PagesAdminPage() {
  const tenant = await prisma.tenant.findUnique({
    where: { id: TENANT_ID },
    select: { theme: true },
  });
  const savedTheme = (tenant?.theme ?? {}) as { themeSettings?: Partial<ThemeSettings> };
  const themeColors = paletteToThemeColors({
    ...DEFAULT_THEME_SETTINGS.colors,
    ...savedTheme.themeSettings?.colors,
  });

  return (
    <div>
      <p className="text-sm text-zinc-500">
        Admin / <span className="text-zinc-700">Pages</span>
      </p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">New Page</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600">
            Build and manage pages with the visual drag-and-drop editor.
            Each page is accessible at <code>/[slug]</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/admin/pages/list" className={secondaryLinkCls}>
            View All Pages
          </a>
          <a href="/admin/pages" className={primaryLinkCls} aria-current="page">
            Create New Page
          </a>
        </div>
      </div>

      <PageCreateEditor themeColors={themeColors} />
    </div>
  );
}
