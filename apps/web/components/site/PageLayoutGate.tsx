"use client";

/**
 * Resolves the Page Layout Builder template for the current pathname on the
 * client. The template list and assignments are loaded once on the server (no
 * request headers), so storefront pages can stay static / ISR.
 *
 * Resolution order matches resolvePageLayout(): per-pathname assignment
 * (highest priority first), then the default template, then the page itself.
 */
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import PageLayoutRenderer from "@/components/admin/page-layout-builder/PageLayoutRenderer";
import type { PageLayoutBlock, ContainerSettings } from "@/lib/page-layout/types";

export type ClientPageLayout = {
  id: string;
  isDefault: boolean;
  blocks: PageLayoutBlock[];
  containerSettings: ContainerSettings;
};

export type ClientPageLayoutAssignment = {
  pageLayoutId: string;
  pageId: string | null;
  priority: number;
};

function normalizePath(value: string): string {
  const path = value.split("?")[0].split("#")[0] || "/";
  if (path.length > 1 && !path.endsWith("/")) return `${path}/`;
  return path;
}

export default function PageLayoutGate({
  layouts,
  assignments,
  children,
}: {
  layouts: ClientPageLayout[];
  assignments: ClientPageLayoutAssignment[];
  children: ReactNode;
}) {
  const pathname = usePathname();

  const normalized = normalizePath(pathname ?? "/");
  const matchedId = assignments
    .filter((a) => a.pageId && normalizePath(a.pageId) === normalized)
    .sort((a, b) => b.priority - a.priority)[0]?.pageLayoutId;
  const layout =
    layouts.find((l) => l.id === matchedId) ??
    layouts.find((l) => l.isDefault) ??
    null;

  if (!layout) return <>{children}</>;

  return (
    <PageLayoutRenderer
      blocks={layout.blocks}
      containerSettings={layout.containerSettings}
    />
  );
}
