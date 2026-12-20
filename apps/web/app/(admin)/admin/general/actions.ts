"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { clearApplicationCaches } from "@/lib/cache-purge";
import { normalizeAltIntroMinWords } from "@/lib/admin/geo-category-alt-intro";
import { readGeneralSettings } from "@/lib/admin/general-settings";
import { revalidateAllGeoPages } from "@/lib/seo/geoRevalidation";
import { requireSection } from "@/modules/auth";
import { TENANT_ID } from "@/modules/shared";
import type { GeneralSettings, GeneralActionResult } from "./types";
import { DEFAULT_GENERAL_SETTINGS } from "./types";

/** Read the tenant's general settings. */
export async function getGeneralSettings(): Promise<GeneralSettings> {
  await requireSection("general");
  return readGeneralSettings();
}

/** Save general settings. */
export async function saveGeneralSettings(formData: FormData): Promise<GeneralActionResult> {
  const actor = await requireSection("general");
  const str = (k: string) => String(formData.get(k) ?? "").trim();
  const bool = (k: string) => formData.get(k) === "on" || formData.get(k) === "true";

  const settings: GeneralSettings = {
    siteTitle: str("siteTitle"),
    tagline: str("tagline"),
    siteIconUrl: str("siteIconUrl"),
    siteLogoUrl: str("siteLogoUrl"),
    siteUrl: str("siteUrl"),
    adminEmail: str("adminEmail"),
    membership: bool("membership"),
    defaultRole: str("defaultRole") || "EDITOR",
    language: str("language") || "en",
    timezone: str("timezone") || "UTC+0",
    dateFormat: str("dateFormat") || "F j, Y",
    customDateFormat: str("customDateFormat"),
    timeFormat: str("timeFormat") || "g:i a",
    customTimeFormat: str("customTimeFormat"),
    weekStartsOn: str("weekStartsOn") || "Monday",
    shippingEnabled: bool("shippingEnabled"),
    shippingFlatRate: (() => {
      const n = Number(str("shippingFlatRate"));
      return Number.isFinite(n) && n >= 0 ? n : 0;
    })(),
    shippingFreeOver: (() => {
      const raw = str("shippingFreeOver");
      if (!raw) return null;
      const n = Number(raw);
      return Number.isFinite(n) && n >= 0 ? n : null;
    })(),
    pricesIncludeTax: bool("pricesIncludeTax"),
    recaptchaEnabled: bool("recaptchaEnabled"),
    recaptchaSiteKey: str("recaptchaSiteKey"),
    recaptchaSecretKey: str("recaptchaSecretKey"),
    recaptchaMinScore: (() => {
      const n = Number(str("recaptchaMinScore"));
      return Number.isFinite(n) && n >= 0 && n <= 1 ? n : DEFAULT_GENERAL_SETTINGS.recaptchaMinScore;
    })(),
    altIntroMinWords: normalizeAltIntroMinWords(str("altIntroMinWords")),
  };

  try {
    const tenant = await prisma.tenant.upsert({
      where: { id: TENANT_ID },
      update: {},
      create: { id: TENANT_ID, name: "Rank Coterie", domainKey: "canopy.local" },
    });
    const theme = (tenant.theme ?? {}) as Record<string, unknown>;
    await prisma.tenant.update({
      where: { id: TENANT_ID },
      data: {
        theme: {
          ...theme,
          generalSettings: settings,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    clearApplicationCaches();
    await logAudit({
      action: "GENERAL_SETTINGS_UPDATE",
      entity: "Tenant",
      entityId: TENANT_ID,
      actorId: actor.id,
    });
    revalidateAllGeoPages();
    revalidatePath("/admin/general");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to save general settings.",
    };
  }
}
