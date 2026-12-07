"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteUrlRedirect } from "@/modules/url-redirects/actions";

export default function DeleteUrlRedirectButton({
  id,
  sourcePath,
  redirectTo,
}: {
  id: string;
  sourcePath: string;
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
        if (!confirm(`Delete the redirect for "${sourcePath}"?`)) return;
        startTransition(async () => {
          const res = await deleteUrlRedirect(id);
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
