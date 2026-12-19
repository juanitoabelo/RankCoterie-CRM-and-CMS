import Link from "next/link";
import { prisma } from "@/modules/shared";
import { requireSection } from "@/modules/auth";
import { FlashBanner } from "@/components/admin/FlashBanner";
import { merchantAddForm, merchantToggleForm } from "./actions";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export const metadata = { title: "Merchants | Admin" };

export default async function AdminMerchantsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  await requireSection("merchants");
  const { error, ok } = await searchParams;
  const [merchants, listings] = await Promise.all([
    prisma.merchant.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { listing: { select: { title: true, status: true } } },
    }),
    prisma.listing.findMany({
      select: { id: true, title: true },
      orderBy: { title: "asc" },
      take: 500,
    }),
  ]);

  const active = merchants.filter((m) => m.status === "ACTIVE").length;

  return (
    <div>
      <FlashBanner error={error} ok={ok} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Merchants</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {merchants.length} total · {active} active (Stripe Connect merchant pool, legacy §4.6)
          </p>
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">Add merchant</h2>
        <p className="mt-1 text-xs text-zinc-500">
          A merchant is a company or person that receives payouts. Link a merchant to an invoice
          to track what is owed to them and the payout estimate.
        </p>
        <form action={merchantAddForm} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Company name *</span>
            <input
              type="text"
              name="name"
              required
              placeholder="Company name"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
            <span className="mt-1 block text-xs text-zinc-400">
              The legal or display name of the merchant. It shows on the merchant list and on
              invoices.
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Contact name</span>
            <input
              type="text"
              name="contactName"
              placeholder="Contact name"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
            <span className="mt-1 block text-xs text-zinc-400">
              The main person to contact at the merchant. Optional.
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Email</span>
            <input
              type="email"
              name="email"
              placeholder="Email"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
            <span className="mt-1 block text-xs text-zinc-400">
              Email for billing or payout questions. Optional.
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Linked listing</span>
            <select
              name="listingId"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-sm"
            >
              <option value="">— no linked listing —</option>
              {listings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-zinc-400">
              The company listing this merchant operates, if any. Optional.
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Stripe Connect account</span>
            <input
              type="text"
              name="stripeAccountId"
              placeholder="Stripe acct_… (Connect)"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 font-mono text-sm"
            />
            <span className="mt-1 block text-xs text-zinc-400">
              The merchant&apos;s Stripe Connect account ID. It must start with <code>acct_</code>.
              The app sends the merchant&apos;s share to this account when a linked invoice is paid.
              This needs Status ACTIVE and Payout method STRIPE_CONNECT. Leave empty if the merchant
              is not connected to Stripe.
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Status</span>
            <select
              name="status"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-sm"
            >
              <option value="INACTIVE">INACTIVE</option>
              <option value="ACTIVE">ACTIVE</option>
            </select>
            <span className="mt-1 block text-xs text-zinc-400">
              ACTIVE means the merchant is in use. INACTIVE means the merchant is paused. You can
              change this later.
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Payout method</span>
            <select
              name="payoutMethod"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-sm"
            >
              <option value="">— payout method —</option>
              <option value="STRIPE_CONNECT">STRIPE_CONNECT</option>
              <option value="ACH">ACH</option>
              <option value="CHECK">CHECK</option>
              <option value="CARD">CARD</option>
            </select>
            <span className="mt-1 block text-xs text-zinc-400">
              How the merchant gets paid. STRIPE_CONNECT pays automatically through the Stripe
              account above when an invoice is paid. ACH, CHECK and CARD are paid by hand; the app
              does not send those payouts.
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-700">Fee %</span>
            <input
              type="number"
              name="feePercent"
              defaultValue="0"
              min="0"
              max="100"
              step="0.01"
              placeholder="Fee %"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
            />
            <span className="mt-1 block text-xs text-zinc-400">
              The platform fee taken from each paid invoice, from 0 to 100. Example: 10 keeps 10%
              and the merchant receives 90%. Use 0 for no fee.
            </span>
          </label>
          <div className="flex items-start sm:col-span-2 lg:col-span-4">
            <button className="rounded-lg bg-zinc-900 px-4 py-1.5 text-sm text-white">
              Add
            </button>
          </div>
        </form>
      </section>

      <table className="mt-6 w-full text-left text-sm">
        <thead className="border-b border-zinc-200 text-xs uppercase text-zinc-400">
          <tr>
            <th className="py-2 pr-4">Merchant</th>
            <th className="py-2 pr-4">Linked listing</th>
            <th className="py-2 pr-4">Stripe Connect</th>
            <th className="py-2 pr-4">Payout</th>
            <th className="py-2 pr-4">Fee</th>
            <th className="py-2 pr-4">Status</th>
            <th className="py-2 pr-4">Created</th>
            <th className="py-2 pr-4">Toggle</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {merchants.map((m) => (
            <tr key={m.id} className="hover:bg-zinc-50">
              <td className="py-3 pr-4">
                <Link href={`/admin/merchants/${m.id}/`} className="font-medium text-zinc-900 hover:underline">
                  {m.name}
                </Link>
                {m.contactName && <p className="text-xs text-zinc-400">{m.contactName}</p>}
                {m.email && <p className="text-xs text-zinc-400">{m.email}</p>}
              </td>
              <td className="py-3 pr-4 text-zinc-600">
                {m.listing ? (
                  <Link href={`/admin/listings/${m.listingId}/edit/`} className="text-zinc-700 hover:underline">
                    {m.listing.title}
                  </Link>
                ) : (
                  "—"
                )}
              </td>
              <td className="py-3 pr-4 font-mono text-xs text-zinc-500">
                {m.stripeAccountId ?? "not connected"}
              </td>
              <td className="py-3 pr-4 text-zinc-600">{m.payoutMethod ?? "—"}</td>
              <td className="py-3 pr-4 text-zinc-600">{m.feePercent.toFixed(2)}%</td>
              <td className="py-3 pr-4">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    m.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                  }`}
                >
                  {m.status}
                </span>
              </td>
              <td className="py-3 pr-4 text-zinc-500">{m.createdAt.toISOString().slice(0, 10)}</td>
              <td className="py-3 pr-4">
                <form action={merchantToggleForm}>
                  <input type="hidden" name="merchantId" value={m.id} />
                  <button className="rounded border border-zinc-300 px-2 py-0.5 text-xs hover:bg-zinc-100">
                    {m.status === "ACTIVE" ? "Deactivate" : "Activate"}
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}