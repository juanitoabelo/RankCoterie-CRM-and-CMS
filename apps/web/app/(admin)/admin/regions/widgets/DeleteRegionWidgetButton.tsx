"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteRegionWidget } from "./actions";

export default function DeleteRegionWidgetButton({
  id,
  title,
  redirectTo,
}: {
  id: string;
  title: string;
  redirectTo?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={isPending}
      className="text-red-600 hover:underline disabled:opacity-40"
      onClick={() => {
        if (!confirm(`Delete "${title}"? This removes its token from all Regions.`)) return;
        startTransition(async () => {
          const res = await deleteRegionWidget(id);
          if (!res.ok) {
            alert(res.error);
            return;
          }
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        });
      }}
    >
      {isPending ? "Deleting..." : "Delete"}
    </button>
  );
}
