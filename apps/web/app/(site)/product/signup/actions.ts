"use server";

import { redirect } from "next/navigation";
import { prisma, TENANT_ID } from "@/modules/shared";
import { hashPassword } from "@/lib/passwords";
import { normalizeUsername, validateUsername } from "@/lib/auth/username";

export async function productVendorSignup(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!email) {
    redirect("/product/signup?error=email_required");
  }
  if (!username) {
    redirect("/product/signup?error=username_required");
  }
  const usernameError = validateUsername(username);
  if (usernameError) {
    redirect("/product/signup?error=" + encodeURIComponent(usernameError));
  }
  if (password.length < 8) {
    redirect("/product/signup?error=password_too_short");
  }
  if (password !== confirmPassword) {
    redirect("/product/signup?error=password_mismatch");
  }

  const existingUser = await prisma.user.findFirst({
    where: { email, tenantId: TENANT_ID },
  });

  if (existingUser) {
    redirect("/product/signup?error=email_exists");
  }

  const usernameOwner = await prisma.user.findFirst({
    where: { tenantId: TENANT_ID, username },
    select: { id: true },
  });

  if (usernameOwner) {
    redirect("/product/signup?error=username_taken");
  }

  await prisma.user.create({
    data: {
      tenantId: TENANT_ID,
      email,
      username,
      passwordHash: hashPassword(password),
      active: true,
    },
  });

  redirect("/product/login");
}