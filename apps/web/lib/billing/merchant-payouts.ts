/**
 * Stripe Connect merchant payouts for client invoices.
 *
 * The client pays the invoice into the site owner's Stripe account (the Sales &
 * Billing gateway). After the invoice is paid, the merchant's share is sent to
 * the merchant's connected Stripe account with a transfer:
 *
 *   net = invoice amount - (invoice amount × feePercent / 100)
 *
 * Payouts run automatically when a payment-link checkout completes. A failed
 * payout is stored as FAILED so an admin can retry it from the merchant page.
 * Refunding a paid invoice reverses the transfer (best effort).
 */
import Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { prisma, TENANT_ID } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { readStripeConfig } from "./checkout";
import { getGatewayForPurpose } from "./gateways";

export type MerchantPayoutSplit = {
  grossCents: number;
  feeCents: number;
  netCents: number;
  gross: Prisma.Decimal;
  fee: Prisma.Decimal;
  net: Prisma.Decimal;
};

/** Split a gross invoice amount into the platform fee and the merchant net. */
export function computeMerchantPayoutSplit(
  amount: Prisma.Decimal | number | string,
  feePercent: Prisma.Decimal | number | string,
): MerchantPayoutSplit {
  const grossCents = Math.max(0, Math.round(Number(amount) * 100));
  const rawFee = Number(feePercent);
  const pct = Number.isFinite(rawFee) ? Math.min(100, Math.max(0, rawFee)) : 0;
  const feeCents = Math.round((grossCents * pct) / 100);
  const netCents = grossCents - feeCents;
  return {
    grossCents,
    feeCents,
    netCents,
    gross: new Prisma.Decimal((grossCents / 100).toFixed(2)),
    fee: new Prisma.Decimal((feeCents / 100).toFixed(2)),
    net: new Prisma.Decimal((netCents / 100).toFixed(2)),
  };
}

export type PayoutSkipReason =
  | "not_paid"
  | "no_merchant"
  | "merchant_inactive"
  | "manual_payout_method"
  | "not_connected"
  | "not_stripe_paid"
  | "zero_net"
  | "already_paid"
  | "reversed";

export const PAYOUT_SKIP_MESSAGES: Record<PayoutSkipReason, string> = {
  not_paid: "Invoice is not paid yet.",
  no_merchant: "Invoice has no merchant.",
  merchant_inactive: "Merchant is INACTIVE.",
  manual_payout_method: "Merchant payout method is not STRIPE_CONNECT.",
  not_connected: "Merchant has no Stripe Connect account ID.",
  not_stripe_paid: "Invoice has no Stripe payment on record.",
  zero_net: "Net payout is $0.00 — nothing to transfer.",
  already_paid: "Merchant payout was already sent for this invoice.",
  reversed: "Merchant payout was reversed for this invoice.",
};

export type SettlePayoutResult =
  | { ok: true; skipped: PayoutSkipReason; message: string }
  | { ok: true; skipped?: undefined; payoutId: string; transferId: string; amount: string; message: string }
  | { ok: false; error: string; payoutId?: string };

async function resolveInvoiceStripeGateway(invoice: {
  gatewayId?: string | null;
}): Promise<{ id: string; type: string; config: unknown } | null> {
  if (invoice.gatewayId) {
    const gw = await prisma.paymentGateway.findUnique({ where: { id: invoice.gatewayId } });
    if (gw) return gw;
  }
  return getGatewayForPurpose("CLIENT_BILLING");
}

/**
 * Pay a merchant for a paid invoice through Stripe Connect.
 * Pass `retry: true` from an admin action to retry a stored FAILED payout.
 */
export async function settleMerchantPayoutForInvoice(
  invoiceId: string,
  options: { retry?: boolean } = {},
): Promise<SettlePayoutResult> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { merchant: true, payout: true },
  });
  if (!invoice) return { ok: false, error: "Invoice not found." };

  const skip = (reason: PayoutSkipReason): SettlePayoutResult => ({
    ok: true,
    skipped: reason,
    message: PAYOUT_SKIP_MESSAGES[reason],
  });

  if (invoice.status !== "APPROVED") return skip("not_paid");

  const merchant = invoice.merchant;
  if (!merchant) return skip("no_merchant");
  if (merchant.status !== "ACTIVE") return skip("merchant_inactive");
  if (merchant.payoutMethod !== "STRIPE_CONNECT") return skip("manual_payout_method");
  if (!merchant.stripeAccountId || !/^acct_/.test(merchant.stripeAccountId)) return skip("not_connected");
  if (!invoice.stripePaymentId) return skip("not_stripe_paid");

  const existing = invoice.payout;
  if (existing) {
    if (existing.status === "PAID") return skip("already_paid");
    if (existing.status === "REVERSED" || existing.status === "REVERSAL_FAILED") return skip("reversed");
    if (existing.status === "FAILED" && !options.retry) {
      return { ok: false, error: existing.error ?? "Merchant payout failed earlier.", payoutId: existing.id };
    }
  }

  const split = computeMerchantPayoutSplit(invoice.amount, merchant.feePercent);
  if (split.netCents <= 0) return skip("zero_net");

  const fail = async (error: string): Promise<SettlePayoutResult> => {
    const payout = await prisma.merchantPayout.upsert({
      where: { invoiceId: invoice.id },
      create: {
        tenantId: TENANT_ID,
        invoiceId: invoice.id,
        merchantId: merchant.id,
        grossAmount: split.gross,
        feeAmount: split.fee,
        netAmount: split.net,
        status: "FAILED",
        error,
      },
      update: { status: "FAILED", error, stripeTransferId: null },
    });
    await logAudit({
      action: "MERCHANT_PAYOUT_FAILED",
      entity: "Invoice",
      entityId: invoice.id,
      reason: `Stripe Connect payout failed for merchant "${merchant.name}": ${error}`,
      meta: { merchantId: merchant.id, netCents: split.netCents, feeCents: split.feeCents },
    });
    return { ok: false, error, payoutId: payout.id };
  };

  const gateway = await resolveInvoiceStripeGateway(invoice);
  if (!gateway || gateway.type !== "STRIPE") {
    return fail("No enabled Sales & Billing Stripe gateway is set up. Configure it under Sales & Billing → Configure Payment Gateway.");
  }
  const cfg = readStripeConfig(gateway.config);
  if (!cfg?.secretKey) {
    return fail(`Sales & Billing gateway "${gateway.id}" has no Stripe secret key.`);
  }

  const stripe = new Stripe(cfg.secretKey);
  try {
    // Tie the transfer to the original charge so Stripe holds the funds from it.
    let sourceTransaction: string | undefined;
    try {
      const intent = await stripe.paymentIntents.retrieve(invoice.stripePaymentId);
      const charge = (intent as unknown as { latest_charge?: string | { id?: string } | null }).latest_charge;
      sourceTransaction = typeof charge === "string" ? charge : charge?.id ?? undefined;
    } catch {
      sourceTransaction = undefined;
    }

    const idempotencyKey =
      existing?.status === "FAILED"
        ? `invoice-payout-${invoice.id}-retry-${existing.updatedAt.getTime()}`
        : `invoice-payout-${invoice.id}`;

    const transfer = await stripe.transfers.create(
      {
        amount: split.netCents,
        currency: "usd",
        destination: merchant.stripeAccountId,
        transfer_group: `invoice_${invoice.id}`,
        metadata: { invoiceId: invoice.id, merchantId: merchant.id },
        ...(sourceTransaction ? { source_transaction: sourceTransaction } : {}),
      },
      { idempotencyKey },
    );

    const payout = await prisma.merchantPayout.upsert({
      where: { invoiceId: invoice.id },
      create: {
        tenantId: TENANT_ID,
        invoiceId: invoice.id,
        merchantId: merchant.id,
        grossAmount: split.gross,
        feeAmount: split.fee,
        netAmount: split.net,
        status: "PAID",
        stripeTransferId: transfer.id,
      },
      update: {
        status: "PAID",
        stripeTransferId: transfer.id,
        grossAmount: split.gross,
        feeAmount: split.fee,
        netAmount: split.net,
        error: null,
      },
    });

    await logAudit({
      action: "MERCHANT_PAYOUT",
      entity: "Invoice",
      entityId: invoice.id,
      reason: `Paid $${split.net.toFixed(2)} to merchant "${merchant.name}" via Stripe Connect (${merchant.stripeAccountId})`,
      meta: {
        merchantId: merchant.id,
        transferId: transfer.id,
        grossCents: split.grossCents,
        feeCents: split.feeCents,
        netCents: split.netCents,
      },
    });

    return {
      ok: true,
      payoutId: payout.id,
      transferId: transfer.id,
      amount: split.net.toFixed(2),
      message: `Paid $${split.net.toFixed(2)} to ${merchant.name}.`,
    };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Stripe transfer failed.");
  }
}

export type ReversePayoutResult =
  | { ok: true; skipped: true; message: string }
  | { ok: true; skipped?: undefined; reversalId: string; message: string }
  | { ok: false; error: string };

/**
 * Reverse the merchant transfer for a refunded/voided invoice.
 * Best effort — the connected account must have enough balance for Stripe to
 * pull the money back.
 */
export async function reverseMerchantPayoutForInvoice(
  invoiceId: string,
  reason: string,
): Promise<ReversePayoutResult> {
  const payout = await prisma.merchantPayout.findUnique({
    where: { invoiceId },
    include: { invoice: { select: { id: true, gatewayId: true } } },
  });
  if (!payout) return { ok: true, skipped: true, message: "No merchant payout to reverse." };
  if (payout.status === "REVERSED") return { ok: true, skipped: true, message: "Merchant payout is already reversed." };
  if (payout.status !== "PAID" && payout.status !== "REVERSAL_FAILED") {
    return { ok: true, skipped: true, message: "No paid merchant payout to reverse." };
  }
  if (!payout.stripeTransferId) return { ok: false, error: "Payout has no Stripe transfer ID." };

  const gateway = await resolveInvoiceStripeGateway(payout.invoice);
  const cfg = gateway ? readStripeConfig(gateway.config) : null;
  if (!gateway || gateway.type !== "STRIPE" || !cfg?.secretKey) {
    const error = "Sales & Billing Stripe gateway is not configured.";
    await prisma.merchantPayout.update({
      where: { id: payout.id },
      data: { status: "REVERSAL_FAILED", error },
    });
    return { ok: false, error };
  }

  try {
    const stripe = new Stripe(cfg.secretKey);
    const reversal = await stripe.transfers.createReversal(
      payout.stripeTransferId,
      {},
      {
        idempotencyKey:
          payout.status === "REVERSAL_FAILED"
            ? `invoice-payout-reverse-${invoiceId}-retry-${payout.updatedAt.getTime()}`
            : `invoice-payout-reverse-${invoiceId}`,
      },
    );
    await prisma.merchantPayout.update({
      where: { id: payout.id },
      data: { status: "REVERSED", error: null },
    });
    await logAudit({
      action: "MERCHANT_PAYOUT_REVERSAL",
      entity: "Invoice",
      entityId: invoiceId,
      reason: `Reversed $${payout.netAmount.toFixed(2)} merchant payout (${reason})`,
      meta: { merchantId: payout.merchantId, transferId: payout.stripeTransferId, reversalId: reversal.id },
    });
    return { ok: true, reversalId: reversal.id, message: "Merchant payout reversed." };
  } catch (e) {
    const error = e instanceof Error ? e.message : "Stripe transfer reversal failed.";
    await prisma.merchantPayout.update({
      where: { id: payout.id },
      data: { status: "REVERSAL_FAILED", error },
    });
    await logAudit({
      action: "MERCHANT_PAYOUT_REVERSAL_FAILED",
      entity: "Invoice",
      entityId: invoiceId,
      reason: `Could not reverse merchant payout: ${error}`,
      meta: { merchantId: payout.merchantId, transferId: payout.stripeTransferId },
    });
    return { ok: false, error };
  }
}
