import { test, expect, type Page } from "@playwright/test";
import { goto } from "./navigation";
import { prisma } from "@/modules/shared";

const SUPER_ADMIN_EMAIL = "juanito.abelo@gmail.com";
const SUPER_ADMIN_PASSWORD = "SuperAdmin123!";
const STAMP = Date.now();

let createdIntegrationId: string | null = null;
let pipelineId: string | null = null;
let dealId: string | null = null;
let reportId: string | null = null;
let dashboardId: string | null = null;

async function loginAsSuperAdmin(page: Page) {
  await goto(page, "/admin/login");
  await page.locator('input[name="email"], input[type="email"]').first().fill(SUPER_ADMIN_EMAIL);
  await page.locator('input[name="password"]').first().fill(SUPER_ADMIN_PASSWORD);
  await Promise.all([
    page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => null),
    page.getByRole("button", { name: /sign in/i }).click(),
  ]);
}

async function waitForRow<T>(query: () => Promise<T | null>, ms = 90000): Promise<T> {
  const start = Date.now();
  let lastError: unknown;
  while (Date.now() - start < ms) {
    try {
      const row = await query();
      if (row) return row;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`row not found within ${ms}ms${lastError ? `: ${lastError}` : ""}`);
}

async function waitForCondition(check: () => Promise<boolean>, ms = 90000): Promise<void> {
  const start = Date.now();
  let lastError: unknown;
  while (Date.now() - start < ms) {
    try {
      if (await check()) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`condition not met within ${ms}ms${lastError ? `: ${lastError}` : ""}`);
}

test.beforeEach(async ({ page }) => {
  await loginAsSuperAdmin(page);
});

test.afterAll(async () => {
  const existingIntegration = await prisma.crmIntegrationSetting.findFirst({
    where: { id: createdIntegrationId ?? "none" },
    select: { id: true },
  });
  if (existingIntegration) {
    await prisma.crmIntegrationSetting.delete({ where: { id: existingIntegration.id } });
  }

  if (dashboardId) {
    await prisma.savedDashboard.deleteMany({ where: { id: dashboardId } });
  }
  if (reportId) {
    await prisma.savedReport.deleteMany({ where: { id: reportId } });
  }
  if (dealId) {
    await prisma.deal.deleteMany({ where: { id: dealId } });
  }
  if (pipelineId) {
    await prisma.crmStage.deleteMany({ where: { pipelineId } });
    await prisma.crmPipeline.deleteMany({ where: { id: pipelineId } });
  }
});

test("admin can save and clear integration overrides from the settings panel", async ({ page }) => {
  const clientId = `e2e-google-client-${STAMP}`;
  const integration = await prisma.crmIntegrationSetting.findFirst({
    select: { id: true },
  });
  if (!integration) createdIntegrationId = null;

  await goto(page, "/admin/crm/settings/integrations");
  await page.locator('input[name="googleClientId"]').fill(clientId);
  await page.getByRole("button", { name: "Save integration settings" }).click();

  const saved = await waitForRow(() =>
    prisma.crmIntegrationSetting.findFirst({
      where: { googleClientId: clientId },
      select: { id: true },
    }),
  );
  createdIntegrationId = saved.id;
  await expect(page.getByText("Integration settings saved.")).toBeVisible();

  await page.locator('input[name="googleClientId"]').fill("");
  await page.getByRole("button", { name: "Save integration settings" }).click();
  await waitForCondition(async () => {
    const row = await prisma.crmIntegrationSetting.findUnique({
      where: { id: saved.id },
      select: { googleClientId: true },
    });
    return row?.googleClientId == null;
  });
  if (!integration) createdIntegrationId = saved.id;
});

test("pipeline filtering and cross-pipeline stage validation work in the CRM board", async ({ page }) => {
  const key = `e2e-pipeline-${STAMP}`;
  const stageKey = `e2e-stage-${STAMP}`;
  const stageName = `E2E Stage ${STAMP}`;
  const title = `E2E multi-pipeline deal ${STAMP}`;

  await goto(page, "/admin/crm/pipelines");
  await page.locator('input[name="name"]').fill(`E2E Pipeline ${STAMP}`);
  await page.locator('input[name="key"]').fill(key);
  await page.getByRole("button", { name: "Create pipeline" }).click();

  const pipeline = await waitForRow(() =>
    prisma.crmPipeline.findFirst({ where: { key }, select: { id: true, name: true, key: true } }),
  );
  pipelineId = pipeline.id;

  const stageForm = page.locator(`form:has(input[name="pipelineId"][value="${pipeline.id}"])`);
  await stageForm.locator('input[name="label"]').fill(stageName);
  await stageForm.locator('input[name="key"]').fill(stageKey);
  await stageForm.getByRole("button", { name: "Add stage" }).click();
  const stage = await waitForRow(() =>
    prisma.crmStage.findFirst({ where: { pipelineId: pipeline.id, key: stageKey }, select: { id: true } }),
  );

  await goto(page, `/admin/crm/pipeline?pipeline=${pipeline.id}`);
  await expect(page.getByLabel("Pipeline")).toHaveValue(pipeline.id);
  await expect(page.getByRole("heading", { name: stageName })).toBeVisible();

  await goto(page, "/admin/crm/deals/new");
  await page.locator('input[name="title"]').fill(`${title} invalid`);
  await page.locator('select[name="stageId"]').selectOption(stage.id);
  await page.getByRole("button", { name: "Create deal" }).click();
  await expect(page.getByText("That stage belongs to a different pipeline.")).toBeVisible();

  await page.locator('input[name="title"]').fill(title);
  await page.locator('input[name="pipelineId"]').evaluate((element, value) => {
    (element as HTMLInputElement).value = value;
  }, pipeline.id);
  await page.locator('select[name="stageId"]').selectOption(stage.id);
  await page.getByRole("button", { name: "Create deal" }).click();

  const deal = await waitForRow(() =>
    prisma.deal.findFirst({
      where: { title },
      select: { id: true, pipelineId: true, stageId: true },
    }),
  );
  dealId = deal.id;
  expect(deal.pipelineId).toBe(pipeline.id);
  expect(deal.stageId).toBe(stage.id);
});

test("admins can create, view, and delete scoped reports and dashboards", async ({ page }) => {
  const reportName = `E2E report ${STAMP}`;
  const dashboardName = `E2E dashboard ${STAMP}`;

  await goto(page, "/admin/crm/reports/builder");
  await page.locator('input[name="name"]').fill(reportName);
  await page.getByRole("button", { name: "Save report" }).click();

  const report = await waitForRow(() =>
    prisma.savedReport.findFirst({ where: { name: reportName }, select: { id: true } }),
  );
  reportId = report.id;

  await goto(page, "/admin/crm/reports/dashboards");
  await page.locator('input[name="name"]').fill(dashboardName);
  await page.getByLabel(reportName).check();
  await page.getByRole("button", { name: "Create dashboard" }).click();

  const dashboard = await waitForRow(() =>
    prisma.savedDashboard.findFirst({ where: { name: dashboardName }, select: { id: true } }),
  );
  dashboardId = dashboard.id;

  await goto(page, `/admin/crm/reports/dashboards/${dashboard.id}`);
  await expect(page.getByRole("heading", { name: dashboardName })).toBeVisible();
  await expect(page.getByRole("heading", { name: reportName })).toBeVisible();

  await page.getByRole("button", { name: "Delete dashboard" }).click();
  await waitForCondition(async () => {
    const row = await prisma.savedDashboard.findUnique({
      where: { id: dashboard.id },
      select: { id: true },
    });
    return row == null;
  });
  dashboardId = null;
});
