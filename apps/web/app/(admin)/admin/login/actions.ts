"use server";

import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { destroySession } from "@/modules/auth";
import { authenticatePortalUser, startPortalSession } from "@/lib/auth/login";
import { ensureSuperAdmin } from "@/lib/bootstrap";

export async function adminLogin(formData: FormData): Promise<void> {
  const identifier = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  await ensureSuperAdmin();

  const result = await authenticatePortalUser(identifier, password);
  if (!result.ok) {
    redirect(`/admin/login?error=${result.code}`);
  }
  const user = result.user;

  // The admin portal is for staff only. Directory/company owners use
  // /listing/login or /company/login instead.
  const isStaff = user.roles.some((r) => r.role !== Role.SUBSCRIBER);
  if (!isStaff) {
    redirect("/admin/login?error=forbidden");
  }

  await startPortalSession(user.id);
  redirect("/admin");
}

export async function adminLogout(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}
