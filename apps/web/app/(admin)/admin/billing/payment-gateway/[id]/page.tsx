/**
 * Edit a Sales & Billing (Stripe, CLIENT_BILLING) payment gateway.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPaymentGatewayById } from "@/modules/ecommerce/queries";
import { requireSection } from "@/modules/auth";
import GatewayEditForm from "@/components/admin/product/GatewayEditForm";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export default async function EditBillingPaymentGatewayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSection("billingPayment");
  const { id } = await params;
  const gateway = await getPaymentGatewayById(id);
  if (!gateway || gateway.purpose !== "CLIENT_BILLING") notFound();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-zinc-500">
          Admin /{" "}
          <Link href="/admin/billing/payment-gateway" className="text-zinc-700 hover:underline">
            Sales &amp; Billing Payment Gateway
          </Link>{" "}
          / <span className="text-zinc-700">{gateway.name}</span>
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900">Edit Payment Gateway</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Update the site owner&apos;s Stripe keys for invoice payments and merchant payouts.
        </p>
      </div>

      <GatewayEditForm
        id={gateway.id}
        scope="billing"
        gateway={{
          name: gateway.name,
          type: gateway.type,
          purpose: gateway.purpose,
          isEnabled: gateway.isEnabled,
          isTestMode: gateway.isTestMode,
          config: gateway.config,
        }}
      />
    </div>
  );
}
