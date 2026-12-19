"use server";

/**
 * Sales & Billing payment gateway actions.
 *
 * These gateways are always Stripe with purpose CLIENT_BILLING. They hold the
 * site owner's Stripe keys for client invoice payments (payment links),
 * refunds, and Stripe Connect merchant payouts. Product orders keep using the
 * gateways under Products → Configure Payment Gateway.
 */
import { revalidatePath } from "next/cache";
import { prisma, TENANT_ID } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { requireSection } from "@/modules/auth";
import { GATEWAY_FIELDS } from "@/components/admin/product/gatewayFields";

export type ActionResult = { ok: true } | { ok: false; error: string };

const CLIENT_BILLING_PURPOSE = "CLIENT_BILLING" as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildStripeConfig(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of GATEWAY_FIELDS.STRIPE ?? []) {
    out[field.name] = String(formData.get(field.name) ?? "").trim();
  }
  return out;
}

function revalidateBillingGatewayPaths() {
  revalidatePath("/admin/billing/payment-gateway");
  revalidatePath("/admin/invoices");
}

export async function createBillingGateway(formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("billingPayment");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { ok: false, error: "Name is required." };

  const config = buildStripeConfig(formData);
  if (!config.secretKey) {
    return { ok: false, error: "Stripe Secret Key is required." };
  }

  try {
    const slug = slugify(name);
    const existing = await prisma.paymentGateway.findFirst({
      where: { tenantId: TENANT_ID, slug },
    });
    if (existing) return { ok: false, error: "A payment gateway with that slug already exists." };

    const isEnabled = formData.get("isEnabled") === "on";
    await prisma.paymentGateway.create({
      data: {
        tenantId: TENANT_ID,
        name,
        slug,
        type: "STRIPE",
        purpose: CLIENT_BILLING_PURPOSE,
        isEnabled,
        config,
      },
    });
    await logAudit({
      action: "PAYMENT_GATEWAY_CREATE",
      entity: "PaymentGateway",
      entityId: slug,
      meta: { name, type: "STRIPE", purpose: CLIENT_BILLING_PURPOSE, scope: "sales-billing" },
      actorId: actor.id,
    });
    revalidateBillingGatewayPaths();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create payment gateway." };
  }
}

export async function updateBillingGateway(id: string, formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("billingPayment");
  const existing = await prisma.paymentGateway.findUnique({ where: { id } });
  if (!existing || existing.purpose !== CLIENT_BILLING_PURPOSE) {
    return { ok: false, error: "Sales & Billing payment gateway not found." };
  }

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { ok: false, error: "Name is required." };

  const config = buildStripeConfig(formData);
  if (!config.secretKey) {
    return { ok: false, error: "Stripe Secret Key is required." };
  }

  try {
    const slug = slugify(name);
    const clash = await prisma.paymentGateway.findFirst({
      where: { tenantId: TENANT_ID, slug, NOT: { id } },
    });
    if (clash) return { ok: false, error: "A payment gateway with that slug already exists." };

    const isEnabled = formData.get("isEnabled") === "on";
    await prisma.paymentGateway.update({
      where: { id },
      data: {
        name,
        slug,
        type: "STRIPE",
        purpose: CLIENT_BILLING_PURPOSE,
        isEnabled,
        config,
      },
    });
    await logAudit({
      action: "PAYMENT_GATEWAY_UPDATE",
      entity: "PaymentGateway",
      entityId: id,
      meta: { name, type: "STRIPE", purpose: CLIENT_BILLING_PURPOSE, scope: "sales-billing" },
      actorId: actor.id,
    });
    revalidateBillingGatewayPaths();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update payment gateway." };
  }
}

export async function deleteBillingGateway(id: string): Promise<ActionResult> {
  await requireSection("billingPayment");
  const existing = await prisma.paymentGateway.findUnique({ where: { id } });
  if (!existing || existing.purpose !== CLIENT_BILLING_PURPOSE) {
    return { ok: false, error: "Sales & Billing payment gateway not found." };
  }
  try {
    await prisma.paymentGateway.delete({ where: { id } });
    await logAudit({
      action: "PAYMENT_GATEWAY_DELETE",
      entity: "PaymentGateway",
      entityId: id,
      meta: { name: existing.name, scope: "sales-billing" },
    });
    revalidateBillingGatewayPaths();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to delete payment gateway." };
  }
}
