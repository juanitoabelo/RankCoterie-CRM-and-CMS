import { test, expect, Page } from "@playwright/test";
import { goto } from "./navigation";
import { loginAsSuperAdmin } from "./admin-auth";
import { prisma, TENANT_ID } from "@/modules/shared";

const STAMP = Date.now();
const GW_NAME = `E2E Billing UI ${STAMP}`;
const GW_NAME_EDITED = `${GW_NAME} Edited`;
const CLIENT_NAME = `E2E BillingPay ${STAMP}`;

const created = {
  gatewayId: "",
  invoiceId: "",
  clientId: "",
};

type GatewayConfig = { secretKey?: string; publishableKey?: string; webhookSecret?: string };

function asConfig(value: unknown): GatewayConfig {
  return value && typeof value === "object" ? (value as GatewayConfig) : {};
}

async function waitForRow<T>(query: () => Promise<T | null>, ms = 90000): Promise<T> {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const row = await query();
    if (row) return row;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`row not found within ${ms}ms`);
}

test.beforeAll(async () => {
  await prisma.paymentGateway.deleteMany({
    where: { name: { startsWith: "E2E Billing UI" } },
  });
  await prisma.client.deleteMany({ where: { lastName: { startsWith: "BillingPay" } } });
});

test.afterAll(async () => {
  if (created.invoiceId) {
    await prisma.invoice.deleteMany({ where: { id: created.invoiceId } });
  }
  if (created.clientId) {
    await prisma.invoice.deleteMany({ where: { clientId: created.clientId } });
    await prisma.client.deleteMany({ where: { id: created.clientId } });
  }
  if (created.gatewayId) {
    await prisma.paymentGateway.deleteMany({ where: { id: created.gatewayId } });
  }
});

async function fillBillingForm(page: Page, name: string, cfg: GatewayConfig) {
  const createForm = page
    .locator("form")
    .filter({ has: page.getByRole("heading", { name: "Add Payment Gateway" }) })
    .first();
  await expect(createForm.locator("#gw-name")).toBeVisible({ timeout: 60000 });
  await createForm.locator("#gw-name").fill(name);
  await createForm.locator("#gw-secretKey").fill(cfg.secretKey ?? "");
  if (cfg.publishableKey) {
    await createForm.locator("#gw-publishableKey").fill(cfg.publishableKey);
  }
  if (cfg.webhookSecret) {
    await createForm.locator("#gw-webhookSecret").fill(cfg.webhookSecret);
  }
  await createForm.getByRole("button", { name: "Create Payment Gateway" }).click();
}

test.describe.serial("Sales & Billing payment gateway", () => {
  test("creates a Stripe gateway from the Sales & Billing page", async ({ page }) => {
    const source = await prisma.paymentGateway.findFirst({
      where: { tenantId: TENANT_ID, type: "STRIPE", isEnabled: true, purpose: { not: "CLIENT_BILLING" } },
    });
    const cfg = asConfig(source?.config);
    expect(cfg.secretKey, "need a Stripe test gateway in the DB").toBeTruthy();

    await loginAsSuperAdmin(page);
    await goto(page, "/admin/billing/payment-gateway");
    await expect(page.getByRole("heading", { name: "Payment Gateway", exact: true })).toBeVisible({
      timeout: 60000,
    });
    await expect(page.getByText("Sales & Billing gateway", { exact: false }).first()).toBeVisible();

    // The create form is a client component. Wait for hydration, submit once,
    // and poll the DB (server actions can be slow under dev compile).
    await page.waitForLoadState("networkidle").catch(() => null);
    await page.waitForTimeout(2500);
    await fillBillingForm(page, GW_NAME, cfg);
    const saved = await waitForRow(
      () => prisma.paymentGateway.findFirst({ where: { tenantId: TENANT_ID, name: GW_NAME } }),
      90000,
    );
    created.gatewayId = saved!.id;
    expect(saved!.type).toBe("STRIPE");
    expect(saved!.purpose).toBe("CLIENT_BILLING");
    expect(saved!.isEnabled).toBe(true);
    expect(asConfig(saved!.config).secretKey).toBe(cfg.secretKey);

    await goto(page, "/admin/billing/payment-gateway");
    const row = page.locator("tbody tr").filter({ hasText: GW_NAME });
    await expect(row).toBeVisible({ timeout: 60000 });
    await expect(row.getByText("CLIENT_BILLING", { exact: true })).toBeVisible();
  });

  test("Products gateway page does not list Sales & Billing gateways", async ({ page }) => {
    await loginAsSuperAdmin(page);
    await goto(page, "/admin/products/payment-gateway");
    await expect(page.getByRole("heading", { name: "Payment Gateway", exact: true })).toBeVisible({
      timeout: 60000,
    });
    // Wait for the table to render, then confirm the billing gateway is absent.
    const source = await prisma.paymentGateway.findFirst({
      where: { tenantId: TENANT_ID, type: "STRIPE", purpose: { not: "CLIENT_BILLING" } },
      select: { name: true },
    });
    if (source) {
      await expect(page.locator("tbody tr").filter({ hasText: source.name }).first()).toBeVisible({
        timeout: 60000,
      });
    }
    await expect(page.locator("tbody").getByText(GW_NAME)).toHaveCount(0);
  });

  test("edits the Sales & Billing gateway", async ({ page }) => {
    await loginAsSuperAdmin(page);
    await goto(page, "/admin/billing/payment-gateway");
    const row = page.locator("tbody tr").filter({ hasText: GW_NAME });
    await expect(row).toBeVisible({ timeout: 60000 });
    await row.getByRole("link", { name: "Edit" }).click();
    await page.waitForURL(new RegExp(`/admin/billing/payment-gateway/${created.gatewayId}`), {
      timeout: 60000,
    });
    await expect(page.getByRole("heading", { name: "Edit Payment Gateway" })).toBeVisible({
      timeout: 60000,
    });
    const nameInput = page.locator("#gw-name");
    await expect(nameInput).toHaveValue(GW_NAME);

    await page.waitForLoadState("networkidle").catch(() => null);
    await page.waitForTimeout(2500);
    const form = page
      .locator("form")
      .filter({ has: page.getByRole("heading", { name: "Gateway Settings" }) })
      .first();
    await form.locator("#gw-name").fill(GW_NAME_EDITED);
    await form.getByRole("button", { name: "Save Changes" }).click();
    const updated = await waitForRow(
      () =>
        prisma.paymentGateway.findUnique({ where: { id: created.gatewayId } }).then((gw) =>
          gw?.name === GW_NAME_EDITED ? gw : null,
        ),
      90000,
    );
    expect(updated.name).toBe(GW_NAME_EDITED);
    expect(updated?.purpose).toBe("CLIENT_BILLING");

    await goto(page, "/admin/billing/payment-gateway");
    await expect(page.locator("tbody tr").filter({ hasText: GW_NAME_EDITED })).toBeVisible({
      timeout: 60000,
    });
  });

  test("payment link uses the Sales & Billing gateway", async ({ page }) => {
    const client = await prisma.client.create({
      data: {
        tenantId: TENANT_ID,
        firstName: "E2E",
        lastName: `BillingPay ${STAMP}`,
        email: `e2e-billing-${STAMP}@example.com`,
      },
    });
    created.clientId = client.id;
    const invoice = await prisma.invoice.create({
      data: {
        clientId: client.id,
        amount: "42.00",
        chargeDate: new Date(),
        status: "ATTEMPTED",
        isRecurring: false,
        retries: 0,
        responseMsg: "E2E billing gateway invoice",
      },
    });
    created.invoiceId = invoice.id;

    await loginAsSuperAdmin(page);
    await goto(page, "/admin/invoices");
    const row = page.locator("tbody tr").filter({ hasText: CLIENT_NAME });
    await expect(row).toBeVisible({ timeout: 60000 });
    await row.getByRole("button", { name: "Pay link", exact: true }).click();

    await page.waitForURL(/\/admin\/invoices\/?\?ok=/, { timeout: 120000 });
    await expect(page.getByRole("status")).toContainText("Payment link created:", {
      timeout: 30000,
    });

    const updated = await waitForRow(async () => {
      const inv = await prisma.invoice.findUnique({ where: { id: created.invoiceId } });
      return inv?.payUrl ? inv : null;
    }, 60000);
    expect(updated.payUrl).toMatch(/^https:\/\/buy\.stripe\.com\//);
    expect(updated.gatewayId).toBe(created.gatewayId);
  });
});
