"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPaymentGateway } from "@/app/(admin)/admin/payment-gateways/actions";
import { createBillingGateway } from "@/app/(admin)/admin/billing/payment-gateway/actions";
import { GATEWAY_FIELDS, GATEWAY_PURPOSE_OPTIONS } from "./gatewayFields";

const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";
const labelCls = "block text-sm font-medium text-zinc-800";

export default function GatewayCreateForm({ scope = "products" }: { scope?: "products" | "billing" }) {
  const billing = scope === "billing";
  const [type, setType] = useState("STRIPE");
  const [message, setMessage] = useState<{ ok: boolean; error?: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const fields = GATEWAY_FIELDS[billing ? "STRIPE" : type] ?? [];
  const purposeOptions = GATEWAY_PURPOSE_OPTIONS.filter((option) => option.value !== "CLIENT_BILLING");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const result = billing ? await createBillingGateway(formData) : await createPaymentGateway(formData);
        if (result.ok) {
          setMessage({ ok: true });
          router.refresh();
        } else {
          setMessage({ ok: false, error: result.error });
        }
      } catch (err) {
        setMessage({ ok: false, error: err instanceof Error ? err.message : "Failed to create gateway." });
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
        Add Payment Gateway
      </h2>
      {billing && (
        <p className="mt-1 text-xs text-zinc-500">
          Sales &amp; Billing: Stripe account for client invoice payments, refunds, and merchant
          payouts. Product orders use Products → Configure Payment Gateway.
        </p>
      )}

      {message && (
        <p className={`mt-3 text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
          {message.ok ? "Gateway created successfully." : message.error}
        </p>
      )}

      <div className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="gw-name">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            id="gw-name"
            type="text"
            name="name"
            required
            className={inputCls}
            placeholder={billing ? "e.g. Sales & Billing Stripe" : "e.g. Stripe Payments"}
          />
        </div>

        {billing ? (
          <>
            <input type="hidden" name="type" value="STRIPE" />
            <input type="hidden" name="purpose" value="CLIENT_BILLING" />
            <p className="text-xs text-zinc-500">
              Type: Stripe · Purpose: Client billing (invoice payments).
            </p>
          </>
        ) : (
          <>
            <div>
              <label className={labelCls} htmlFor="gw-type">
                Type <span className="text-red-500">*</span>
              </label>
              <select
                id="gw-type"
                name="type"
                required
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setMessage(null);
                }}
                className={inputCls}
              >
                <option value="STRIPE">Stripe</option>
                <option value="PAYPAL">PayPal</option>
                <option value="SQUARE">Square</option>
                <option value="MANUAL">Manual / Cash on Delivery</option>
              </select>
            </div>

            <div>
              <label className={labelCls} htmlFor="gw-purpose">
                Purpose
              </label>
              <select id="gw-purpose" name="purpose" defaultValue="GENERAL" className={inputCls}>
                {purposeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-zinc-500">
                Storefront orders and listing plans can use separate accounts. Client billing
                gateways live under Sales &amp; Billing → Configure Payment Gateway.
              </p>
            </div>
          </>
        )}

        {fields.map((field) =>
          field.checkbox ? (
            <label key={field.name} className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                name={field.name}
                defaultChecked
                className="h-4 w-4 rounded border-zinc-400"
              />
              {field.label}
            </label>
          ) : (
            <div key={field.name}>
              <label className={labelCls} htmlFor={`gw-${field.name}`}>
                {field.label}
              </label>
              <input
                id={`gw-${field.name}`}
                type={field.type}
                name={field.name}
                className={inputCls}
                placeholder={field.placeholder}
              />
            </div>
          ),
        )}

        {!billing && type === "MANUAL" && (
          <p className="text-xs text-zinc-500">
            Manual gateways require no API credentials — orders are marked for offline payment.
          </p>
        )}

        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            name="isEnabled"
            defaultChecked
            className="h-4 w-4 rounded border-zinc-400"
          />
          Enabled
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
        >
          {isPending ? "Creating…" : "Create Payment Gateway"}
        </button>
      </div>
    </form>
  );
}
