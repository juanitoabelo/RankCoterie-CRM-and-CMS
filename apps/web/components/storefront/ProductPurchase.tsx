"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { purchaseProduct } from "@/app/(site)/checkout/actions";
import { notifyCartUpdated } from "@/lib/cart-event";
import { isValidUrl } from "@/lib/page-builder/validate";
import { isPurchasableProductType } from "@/modules/ecommerce/cart-pricing";
import { useProductTemplateContext } from "./ProductTemplateContext";
import AddressFields from "./AddressFields";

export type PurchaseGateway = {
  id: string;
  name: string;
  type: string;
};

const GATEWAY_HINTS: Record<string, string> = {
  STRIPE: "Pay securely with card via Stripe",
  PAYPAL: "Pay with PayPal",
  SQUARE: "Pay with Square",
  MANUAL: "Pay offline / cash on delivery",
};

const TYPE_BUTTON_LABEL: Record<string, string> = {
  SUBSCRIPTION: "Start subscription",
  SERVICE: "Book now",
  EXTERNAL: "Visit product site",
};

function isSafeExternalUrl(value: string | null | undefined): value is string {
  if (!value || !isValidUrl(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function ProductPurchase({
  productId,
  gateways,
}: {
  productId?: string;
  gateways?: PurchaseGateway[];
}) {
  const context = useProductTemplateContext();
  const product = context?.product;
  const id = productId ?? product?.id ?? "";
  const activeGateways = gateways ?? context?.gateways ?? [];
  const selectedVariantId = context?.selectedVariantId ?? null;
  const selectedOptions = context?.selectedOptions ?? {};
  const quantity = context?.quantity ?? 1;
  const manageStock = context?.manageStock ?? product?.manageStock ?? false;
  const stockQuantity = context?.stockQuantity ?? product?.stockQuantity ?? null;
  const stockStatus = context?.stockStatus ?? product?.stockStatus;
  const backorders = context?.backorders ?? product?.backorders ?? "no";
  const type = product?.type ?? "SIMPLE";
  const [message, setMessage] = useState<{ ok: boolean; error?: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");
  const [checkoutToken] = useState(() => crypto.randomUUID());
  const [hydrated, setHydrated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setHydrated(true);
  }, []);

  const soldOut = stockStatus === "OUT_OF_STOCK" && backorders !== "yes" && backorders !== "notify";
  const maxQuantity = manageStock && stockQuantity !== null ? Math.max(1, stockQuantity) : 99;
  const childLinks = (context?.product.links ?? []).filter(
    (link) =>
      (type === "BUNDLE" ? link.type === "BUNDLE_CHILD" : link.type === "GROUPED_CHILD") &&
      isPurchasableProductType(link.product.type),
  );

  const addChildrenToCart = async (goToCart: boolean) => {
    if (adding || childLinks.length === 0) return;
    setAdding(true);
    setMessage(null);
    let itemCount = 0;
    try {
      if (type === "BUNDLE") {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: id,
            quantity: 1,
            bundleChildren: childLinks.map((link) => ({ productId: link.product.id, quantity: 1 })),
          }),
        });
        const json = (await res.json()) as { ok: boolean; error?: string; itemCount?: number };
        if (!json.ok) throw new Error(json.error ?? "Failed to add bundle to cart.");
        itemCount = json.itemCount ?? itemCount;
      } else {
        for (const link of childLinks) {
          const res = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId: link.product.id, quantity: 1 }),
          });
          const json = (await res.json()) as { ok: boolean; error?: string; itemCount?: number };
          if (!json.ok) throw new Error(json.error ?? `Failed to add ${link.product.name}.`);
          itemCount = json.itemCount ?? itemCount;
        }
      }
      notifyCartUpdated(itemCount);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 2200);
      if (goToCart) router.push("/cart");
    } catch (err) {
      setMessage({ ok: false, error: err instanceof Error ? err.message : "Failed to add products." });
    } finally {
      setAdding(false);
    }
  };

  if (type === "EXTERNAL") {
    if (isSafeExternalUrl(product?.externalUrl)) {
      return (
        <a
          href={product.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pdp-primary-button text-center"
        >
          {product.externalButtonText || "Visit product site"}
        </a>
      );
    }
    return (
      <div className="pdp-purchase-card">
        <p className="text-sm text-zinc-600">The external product link is not available.</p>
      </div>
    );
  }

  if (type === "GROUPED" || type === "BUNDLE") {
    return (
      <div className="pdp-purchase-card">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          {type === "BUNDLE" ? "Included in this bundle" : "Products in this group"}
        </h2>
        {childLinks.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-600">
            No purchasable products have been added to this {type.toLowerCase()} yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {childLinks.map((link) => (
              <li key={link.id}>
                <a href={`/${link.product.slug}`} className="text-sm text-zinc-700 underline underline-offset-2">
                  {link.product.name}
                </a>
              </li>
            ))}
          </ul>
        )}
        {message && <p className="mt-3 text-sm text-red-600">{message.error}</p>}
        <button
          type="button"
          disabled={adding || childLinks.length === 0}
          onClick={() => addChildrenToCart(type === "BUNDLE")}
          className="pdp-primary-button mt-4 w-full disabled:opacity-60"
        >
          {added ? "Added to cart ✓" : adding ? "Adding…" : type === "BUNDLE" ? "Add bundle to cart" : "Add all to cart"}
        </button>
      </div>
    );
  }

  if (activeGateways.length === 0) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
        Payments are not available yet — no payment gateway is enabled for this store.
      </div>
    );
  }

  const addToCart = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (adding || soldOut || !id) return;
    setAdding(true);
    setMessage(null);
    try {
      const qtyInput = e.currentTarget.form?.elements.namedItem("quantity") as HTMLInputElement | null;
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: id,
          variantId: selectedVariantId,
          options: selectedOptions,
          quantity: parseInt(qtyInput?.value ?? String(quantity), 10) || 1,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; itemCount?: number };
      if (json.ok) {
        notifyCartUpdated(json.itemCount);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 2200);
      } else {
        setMessage({ ok: false, error: json.error ?? "Failed to add to cart." });
      }
    } catch {
      setMessage({ ok: false, error: "Failed to add to cart." });
    } finally {
      setAdding(false);
    }
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (soldOut) return;
    setMessage(null);
    const formData = new FormData(e.currentTarget);
    formData.set("productId", id);
    formData.set("variantId", selectedVariantId ?? "");
    formData.set("options", JSON.stringify(selectedOptions));
    startTransition(async () => {
      try {
        const result = await purchaseProduct(formData);
        if (result.ok) {
          if (/^https?:\/\//.test(result.url)) {
            window.location.assign(result.url);
          } else {
            router.push(result.url);
          }
        } else {
          setMessage({ ok: false, error: result.error });
        }
      } catch (err) {
        setMessage({ ok: false, error: err instanceof Error ? err.message : "Checkout failed." });
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="pdp-purchase-card" data-lpignore="true" suppressHydrationWarning>
      <input type="hidden" name="checkoutToken" value={checkoutToken} suppressHydrationWarning={true} data-lpignore="true" />
      <input type="hidden" name="variantId" value={selectedVariantId ?? ""} suppressHydrationWarning={true} />
      <input type="hidden" name="options" value={JSON.stringify(selectedOptions)} suppressHydrationWarning={true} />
      <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
        Payment method
      </h2>

      {message && (
        <p className={`mt-3 text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
          {message.ok ? "" : message.error}
        </p>
      )}

      <div className="mt-3 space-y-2">
        {activeGateways.map((gw, i) => (
          <label
            key={gw.id}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 px-3 py-2.5 hover:border-zinc-400"
          >
            <input
              type="radio"
              name="gatewayId"
              value={gw.id}
              defaultChecked={i === 0}
              suppressHydrationWarning={true}
              className="mt-0.5 h-4 w-4 border-zinc-300"
            />
            <span>
              <span className="block text-sm font-medium text-zinc-900">{gw.name}</span>
              <span className="block text-xs text-zinc-500">
                {GATEWAY_HINTS[gw.type] ?? gw.type}
              </span>
            </span>
          </label>
        ))}
      </div>

      <div className="mt-4 grid gap-2">
        <div className="grid grid-cols-[80px_1fr] gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600" htmlFor="buy-qty">
              Qty
            </label>
            {hydrated && (
              <input
                id="buy-qty"
                type="number"
                name="quantity"
                min={1}
                max={maxQuantity}
                defaultValue={quantity}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-2 py-2 text-sm"
              />
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600" htmlFor="buy-email">
              Email <span className="text-zinc-400">(optional)</span>
            </label>
            {hydrated && (
              <input
                id="buy-email"
                type="email"
                name="email"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                placeholder="you@example.com"
                data-lpignore="true"
              />
            )}
          </div>
        </div>

        {type === "SERVICE" && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600" htmlFor="buy-service-date">
                Service date
              </label>
              {hydrated && (
                <input
                  id="buy-service-date"
                  type="date"
                  name="serviceDate"
                  min={new Date().toISOString().slice(0, 10)}
                  required
                  data-lpignore="true"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600" htmlFor="buy-service-time">
                Service time
              </label>
              {hydrated && (
                <input
                  id="buy-service-time"
                  type="time"
                  name="serviceTime"
                  required
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              )}
            </div>
          </div>
        )}

        <AddressFields
          idPrefix="buy"
          country={country}
          state={state}
          onCountryChange={setCountry}
          onStateChange={setState}
        />

        <button
          type="submit"
          disabled={isPending || soldOut}
          className="pdp-primary-button disabled:opacity-60"
        >
          {isPending ? "Processing…" : soldOut ? "Sold out" : TYPE_BUTTON_LABEL[type] ?? "Buy now"}
        </button>
        <button
          type="button"
          disabled={adding || soldOut}
          onClick={addToCart}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
        >
          {added ? "Added to cart ✓" : adding ? "Adding…" : "Add to cart"}
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-zinc-400">
        You&apos;ll be redirected to complete payment securely.
      </p>
    </form>
  );
}
