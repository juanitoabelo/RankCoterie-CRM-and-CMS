import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const h = vi.hoisted(() => ({
  invoiceFindUnique: vi.fn(),
  payoutUpsert: vi.fn(),
  payoutFindUnique: vi.fn(),
  payoutUpdate: vi.fn(),
  gatewayFindUnique: vi.fn(),
  gatewayFindFirst: vi.fn(),
  transferCreate: vi.fn(),
  transferReversal: vi.fn(),
  paymentIntentRetrieve: vi.fn(),
  logAudit: vi.fn(),
  readStripeConfig: vi.fn(),
}));

vi.mock("@/modules/shared", () => ({
  prisma: {
    invoice: { findUnique: h.invoiceFindUnique },
    merchantPayout: {
      upsert: h.payoutUpsert,
      findUnique: h.payoutFindUnique,
      update: h.payoutUpdate,
    },
    paymentGateway: { findUnique: h.gatewayFindUnique },
  },
  TENANT_ID: "tenant-test",
}));
vi.mock("@/lib/audit", () => ({ logAudit: h.logAudit }));
vi.mock("./checkout", () => ({ readStripeConfig: h.readStripeConfig }));
vi.mock("./gateways", () => ({ getGatewayForPurpose: h.gatewayFindFirst }));
vi.mock("stripe", () => ({
  default: class StripeMock {
    transfers = { create: h.transferCreate, createReversal: h.transferReversal };
    paymentIntents = { retrieve: h.paymentIntentRetrieve };
  },
}));

import {
  computeMerchantPayoutSplit,
  reverseMerchantPayoutForInvoice,
  settleMerchantPayoutForInvoice,
} from "./merchant-payouts";

const merchant = (overrides: Record<string, unknown> = {}) => ({
  id: "mer_1",
  name: "Acme Roofing",
  stripeAccountId: "acct_123",
  status: "ACTIVE",
  payoutMethod: "STRIPE_CONNECT",
  feePercent: new Prisma.Decimal("10"),
  ...overrides,
});

const invoice = (overrides: Record<string, unknown> = {}) => ({
  id: "inv_1",
  status: "APPROVED",
  amount: new Prisma.Decimal("100.00"),
  stripePaymentId: "pi_1",
  gatewayId: "gw_1",
  merchant: merchant(),
  payout: null,
  ...overrides,
});

const stripeGateway = { id: "gw_1", type: "STRIPE", config: { secretKey: "sk_test_x" } };

beforeEach(() => {
  vi.clearAllMocks();
  h.readStripeConfig.mockReturnValue({ secretKey: "sk_test_x" });
  h.gatewayFindUnique.mockResolvedValue(stripeGateway);
  h.gatewayFindFirst.mockResolvedValue(stripeGateway);
  h.paymentIntentRetrieve.mockResolvedValue({ latest_charge: "ch_1" });
  h.transferCreate.mockResolvedValue({ id: "tr_1" });
  h.transferReversal.mockResolvedValue({ id: "trr_1" });
  h.payoutUpsert.mockResolvedValue({ id: "po_1" });
  h.logAudit.mockResolvedValue(undefined);
});

describe("computeMerchantPayoutSplit", () => {
  it("takes the platform fee percent and leaves the rest for the merchant", () => {
    const split = computeMerchantPayoutSplit("100.00", "10");
    expect(split.grossCents).toBe(10000);
    expect(split.feeCents).toBe(1000);
    expect(split.netCents).toBe(9000);
    expect(split.net.toFixed(2)).toBe("90.00");
  });

  it("rounds to the nearest cent", () => {
    const split = computeMerchantPayoutSplit("19.99", "2.5");
    expect(split.grossCents).toBe(1999);
    expect(split.feeCents).toBe(50);
    expect(split.netCents).toBe(1949);
  });

  it("gives the full amount to the merchant when fee is 0", () => {
    expect(computeMerchantPayoutSplit("42.00", "0").netCents).toBe(4200);
  });
});

describe("settleMerchantPayoutForInvoice", () => {
  it("sends the merchant net to their Stripe Connect account", async () => {
    h.invoiceFindUnique.mockResolvedValue(invoice());

    const result = await settleMerchantPayoutForInvoice("inv_1");

    expect(result).toMatchObject({ ok: true, transferId: "tr_1", amount: "90.00" });
    expect(h.transferCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 9000,
        currency: "usd",
        destination: "acct_123",
        source_transaction: "ch_1",
        transfer_group: "invoice_inv_1",
      }),
      { idempotencyKey: "invoice-payout-inv_1" },
    );
    expect(h.payoutUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { invoiceId: "inv_1" },
        update: expect.objectContaining({ status: "PAID", stripeTransferId: "tr_1" }),
      }),
    );
    expect(h.logAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "MERCHANT_PAYOUT", entityId: "inv_1" }),
    );
  });

  it("still transfers when the payment intent has no charge to tie to", async () => {
    h.invoiceFindUnique.mockResolvedValue(invoice());
    h.paymentIntentRetrieve.mockResolvedValue({ latest_charge: null });

    const result = await settleMerchantPayoutForInvoice("inv_1");

    expect(result.ok).toBe(true);
    const transferArgs = h.transferCreate.mock.calls[0][0];
    expect(transferArgs.source_transaction).toBeUndefined();
  });

  it.each([
    ["invoice not paid", { status: "ATTEMPTED" }, "not_paid"],
    ["no merchant", { merchant: null }, "no_merchant"],
    ["merchant inactive", { merchant: merchant({ status: "INACTIVE" }) }, "merchant_inactive"],
    ["manual payout method", { merchant: merchant({ payoutMethod: "ACH" }) }, "manual_payout_method"],
    ["not connected", { merchant: merchant({ stripeAccountId: null }) }, "not_connected"],
    ["no Stripe payment", { stripePaymentId: null }, "not_stripe_paid"],
    ["already paid out", { payout: { id: "po_1", status: "PAID" } }, "already_paid"],
  ])("skips %s without transferring", async (_label, overrides, reason) => {
    h.invoiceFindUnique.mockResolvedValue(invoice(overrides));

    const result = await settleMerchantPayoutForInvoice("inv_1");

    expect(result).toMatchObject({ ok: true, skipped: reason });
    expect(h.transferCreate).not.toHaveBeenCalled();
    expect(h.payoutUpsert).not.toHaveBeenCalled();
  });

  it("skips when the fee leaves nothing for the merchant", async () => {
    h.invoiceFindUnique.mockResolvedValue(invoice({ merchant: merchant({ feePercent: new Prisma.Decimal("100") }) }));

    const result = await settleMerchantPayoutForInvoice("inv_1");

    expect(result).toMatchObject({ ok: true, skipped: "zero_net" });
    expect(h.transferCreate).not.toHaveBeenCalled();
  });

  it("does not retry a stored failure unless retry is requested", async () => {
    h.invoiceFindUnique.mockResolvedValue(
      invoice({ payout: { id: "po_1", status: "FAILED", error: "insufficient funds" } }),
    );

    const result = await settleMerchantPayoutForInvoice("inv_1");

    expect(result).toEqual({ ok: false, error: "insufficient funds", payoutId: "po_1" });
    expect(h.transferCreate).not.toHaveBeenCalled();
  });

  it("retries a failed payout with a fresh idempotency key", async () => {
    const failedAt = new Date("2026-12-19T10:00:00Z");
    h.invoiceFindUnique.mockResolvedValue(
      invoice({ payout: { id: "po_1", status: "FAILED", error: "insufficient funds", updatedAt: failedAt } }),
    );

    const result = await settleMerchantPayoutForInvoice("inv_1", { retry: true });

    expect(result.ok).toBe(true);
    expect(h.transferCreate).toHaveBeenCalledWith(
      expect.anything(),
      { idempotencyKey: `invoice-payout-inv_1-retry-${failedAt.getTime()}` },
    );
  });

  it("records a FAILED payout when Stripe rejects the transfer", async () => {
    h.invoiceFindUnique.mockResolvedValue(invoice());
    h.transferCreate.mockRejectedValue(new Error("Insufficient funds in Stripe balance"));

    const result = await settleMerchantPayoutForInvoice("inv_1");

    expect(result).toEqual({
      ok: false,
      error: "Insufficient funds in Stripe balance",
      payoutId: "po_1",
    });
    expect(h.payoutUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ status: "FAILED", error: "Insufficient funds in Stripe balance" }),
      }),
    );
    expect(h.logAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "MERCHANT_PAYOUT_FAILED", entityId: "inv_1" }),
    );
  });

  it("records a FAILED payout when no Sales & Billing Stripe gateway exists", async () => {
    h.invoiceFindUnique.mockResolvedValue(invoice({ gatewayId: null }));
    h.gatewayFindUnique.mockResolvedValue(null);
    h.gatewayFindFirst.mockResolvedValue(null);

    const result = await settleMerchantPayoutForInvoice("inv_1");

    expect(result.ok).toBe(false);
    expect((result as { error: string }).error).toContain("Sales & Billing");
    expect(h.transferCreate).not.toHaveBeenCalled();
    expect(h.payoutUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: expect.objectContaining({ status: "FAILED" }) }),
    );
  });
});

describe("reverseMerchantPayoutForInvoice", () => {
  const paidPayout = {
    id: "po_1",
    invoiceId: "inv_1",
    merchantId: "mer_1",
    netAmount: new Prisma.Decimal("90.00"),
    status: "PAID",
    stripeTransferId: "tr_1",
    updatedAt: new Date("2026-12-19T10:00:00Z"),
    invoice: { id: "inv_1", gatewayId: "gw_1" },
  };

  it("reverses the transfer and marks the payout REVERSED", async () => {
    h.payoutFindUnique.mockResolvedValue(paidPayout);

    const result = await reverseMerchantPayoutForInvoice("inv_1", "invoice refunded");

    expect(result).toMatchObject({ ok: true, reversalId: "trr_1" });
    expect(h.transferReversal).toHaveBeenCalledWith(
      "tr_1",
      {},
      { idempotencyKey: "invoice-payout-reverse-inv_1" },
    );
    expect(h.payoutUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: "REVERSED", error: null } }),
    );
  });

  it("does nothing when no payout exists", async () => {
    h.payoutFindUnique.mockResolvedValue(null);
    const result = await reverseMerchantPayoutForInvoice("inv_1", "refund");
    expect(result).toMatchObject({ ok: true, skipped: true });
    expect(h.transferReversal).not.toHaveBeenCalled();
  });

  it("records REVERSAL_FAILED when Stripe rejects the reversal", async () => {
    h.payoutFindUnique.mockResolvedValue(paidPayout);
    h.transferReversal.mockRejectedValue(new Error("insufficient funds in connected account"));

    const result = await reverseMerchantPayoutForInvoice("inv_1", "refund");

    expect(result.ok).toBe(false);
    expect(h.payoutUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: "REVERSAL_FAILED", error: "insufficient funds in connected account" },
      }),
    );
  });
});
