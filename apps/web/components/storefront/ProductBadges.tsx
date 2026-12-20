"use client";

import { useProductTemplateContext } from "./ProductTemplateContext";

export default function ProductBadges({
  showSale = true,
  showStock = true,
  showType = true,
}: {
  showSale?: boolean;
  showStock?: boolean;
  showType?: boolean;
} = {}) {
  const context = useProductTemplateContext();
  if (!context || context.badges.length === 0) return null;

  const badges = context.badges.filter((badge) => {
    const lower = badge.toLowerCase();
    if (!showSale && lower.includes("sale")) return false;
    if (!showStock && (lower.includes("stock") || lower.includes("out of stock") || lower.includes("in stock"))) return false;
    if (!showType && lower.includes("type")) return false;
    return true;
  });
  if (badges.length === 0) return null;

  return (
    <div className="pdp-badges" aria-label="Product highlights">
      {badges.map((badge) => (
        <span key={badge} className="pdp-badge">
          {badge}
        </span>
      ))}
    </div>
  );
}
