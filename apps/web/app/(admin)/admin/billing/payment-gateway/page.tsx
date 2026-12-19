/**
 * Sales & Billing → Configure Payment Gateway.
 * Holds the site owner's Stripe account for client invoice payments only.
 */
import Link from "next/link";
import { prisma, TENANT_ID } from "@/modules/shared";
import { requireSection } from "@/modules/auth";
import { deleteBillingGateway } from "./actions";
import { EntityDeleteButton } from "@/components/admin/product/TaxonomyForms";
import GatewayCreateForm from "@/components/admin/product/GatewayCreateForm";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export const metadata = { title: "Sales & Billing Payment Gateway | Admin" };

export default async function BillingPaymentGatewayPage() {
  await requireSection("billingPayment");
  const gateways = await prisma.paymentGateway.findMany({
    where: { tenantId: TENANT_ID, purpose: "CLIENT_BILLING" },
    orderBy: { priority: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-zinc-500">
          Admin / <span className="text-zinc-700">Sales &amp; Billing</span> /{" "}
          <span className="text-zinc-700">Payment Gateway</span>
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900">Payment Gateway</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {gateways.length} Sales &amp; Billing gateway{gateways.length === 1 ? "" : "s"} configured
        </p>
        <p className="mt-2 max-w-3xl text-xs text-zinc-500">
          These Stripe keys take client invoice payments (payment links), refunds, and Stripe
          Connect merchant payouts. Product orders use Products → Configure Payment Gateway.
          Webhook endpoint: <code className="font-mono">/api/webhooks/stripe</code>.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Purpose</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {gateways.map((gw) => (
                <tr key={gw.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium text-zinc-900">{gw.name}</td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-700">
                      {gw.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                      CLIENT_BILLING
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        gw.isEnabled
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {gw.isEnabled ? "Enabled" : "Disabled"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/billing/payment-gateway/${gw.id}`}
                      className="mr-3 text-sm text-zinc-600 hover:text-zinc-900 hover:underline"
                    >
                      Edit
                    </Link>
                    <EntityDeleteButton
                      id={gw.id}
                      name={gw.name}
                      action={deleteBillingGateway}
                    />
                  </td>
                </tr>
              ))}
              {gateways.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-zinc-500">
                    No Sales &amp; Billing gateway yet — add your Stripe account on the right.
                    Payment links and merchant payouts will not work until an enabled gateway exists.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <GatewayCreateForm scope="billing" />
      </div>
    </div>
  );
}
