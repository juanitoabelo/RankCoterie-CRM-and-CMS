"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "./actions";
import RichTextarea from "@/components/admin/RichTextarea";

type Values = { title: string; tokenName: string; content: string };

export default function RegionWidgetForm({
  initial,
  submitLabel,
  action,
  redirectBase = "/admin/regions/widgets",
}: {
  initial: Values;
  submitLabel: string;
  action: (formData: FormData) => Promise<ActionResult & { id?: string }>;
  redirectBase?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(initial);
  const [message, setMessage] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    formData.set("title", values.title);
    formData.set("tokenName", values.tokenName);
    formData.set("content", values.content);
    setMessage(null);
    startTransition(async () => {
      const res = await action(formData);
      setMessage(res);
      if (res.ok) {
        router.push(res.id ? `${redirectBase}/${res.id}` : redirectBase);
        router.refresh();
      }
    });
  }

  return (
    <form action={onSubmit} className="mt-6 space-y-6">
      {message && (
        <p className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
          {message.ok ? "Saved." : message.error}
        </p>
      )}

      <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-800">Title</label>
          <input
            value={values.title}
            onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
            className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            placeholder="e.g. Thanksgiving"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-800">Token Name</label>
          <input
            value={values.tokenName}
            onChange={(e) => setValues((v) => ({ ...v, tokenName: e.target.value }))}
            className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            placeholder="thanksgiving"
            required
          />
          <p className="mt-1 text-xs text-zinc-500">
            Use in Region Content Box 1/2 as <code>{`{{ ${values.tokenName.trim() || "token_name"} }}`}</code>
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <RichTextarea
          name="content"
          label="Content"
          value={values.content}
          onChange={(content) => setValues((v) => ({ ...v, content }))}
          placeholder="Widget content..."
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={() => router.push(redirectBase)}
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
