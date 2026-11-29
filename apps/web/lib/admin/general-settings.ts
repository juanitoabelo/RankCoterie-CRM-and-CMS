import type { GeneralSettings } from "@/app/(admin)/admin/general/types";
import { DEFAULT_GENERAL_SETTINGS } from "@/app/(admin)/admin/general/types";
import { normalizeAltIntroMinWords } from "@/lib/admin/geo-category-alt-intro";
import { prisma, TENANT_ID } from "@/modules/shared";

export async function readGeneralSettings(): Promise<GeneralSettings> {
  const tenant = await prisma.tenant.findUnique({ where: { id: TENANT_ID } });
  const theme = (tenant?.theme ?? {}) as { generalSettings?: Partial<GeneralSettings> };
  return { ...DEFAULT_GENERAL_SETTINGS, ...theme.generalSettings };
}

export async function getAltIntroMinWords(): Promise<number> {
  const settings = await readGeneralSettings();
  return normalizeAltIntroMinWords(settings.altIntroMinWords);
}
