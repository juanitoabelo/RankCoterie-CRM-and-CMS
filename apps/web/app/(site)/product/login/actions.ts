"use server";

import { redirect } from "next/navigation";
import { prisma, TENANT_ID } from "@/modules/shared";
import { destroySession } from "@/modules/auth";
import { authenticatePortalUser, startPortalSession } from "@/lib/auth/login";

/** Product-vendor portal login — for users who own at least one product. */
export async function productLogin(formData: FormData): Promise<void> {
  const identifier = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await authenticatePortalUser(identifier, password);
  if (!result.ok) {
    redirect(`/product/login?error=${result.code}`);
  }
  const user = result.user;
  const productCount = await prisma.product.count({
    where: { vendorId: user.id, tenantId: TENANT_ID },
  });
  if (productCount === 0) {
    await destroySession();
    redirect(`/product/login?error=forbidden`);
  }
  await startPortalSession(user.id);
  redirect("/admin/products?vendor=1");
}

export async function productLogout(): Promise<void> {
  await destroySession();
  redirect("/product/login");
}