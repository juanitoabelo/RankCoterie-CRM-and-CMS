"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { RedirectActionResult } from "@/modules/url-redirects/actions";

export type UrlRedirectValues = {
  id?: string;
  sourcePath: string;
  destination: string;
  statusCode: number;
  note: string;
  isActive: boolean;
};

const STATUS_OPTIONS = [
  { value: 301, label: "301 — Permanent (recommended for migrations)" },
  { value: 302, label: "302 — Temporary" },
  { value: 307, label: "307 — Temporary (preserve method)" },
  { value: 308, label: "308 — Permanent (preserve method)" },
];

export default function UrlRedirectForm({
  initial,
  submitLabel,
  action,
}: {
  initial?: Partial<UrlRedirectValues>;
  submitLabel: string;
  action: (formData: FormData) => Promise<RedirectActionResult & { id?: string }>;
}) {
  const router = useRouter();
  const [values, setValues] = useState<UrlRedirectValues>({
    id: initial?.id,
    sourcePath: initial?.sourcePath ?? "",
    destination: initial?.destination ?? "",
    statusCode: initial?.statusCode ?? 301,
    note: initial?.note ?? "",
    isActive: initial?.isActive ?? true,
  });
  const [message, setMessage] = useState<RedirectActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    if (values.id) formData.set("id", values.id);
    formData.set("sourcePath", values.sourcePath);
    formData.set("destination", values.destination);
    formData.set("statusCode", String(values.statusCode));
    formData.set("note", values.note);
    formData.set("isActive", values.isActive ? "on" : "off");

    setMessage(null);
    startTransition(async () => {
      const res = await action(formData);
      setMessage(res);
      if (res.ok) {
        router.push("/admin/url-redirects");
        router.refresh();
      }
    });
  }

  return (
    <form action={onSubmit} className="mt-6 space-y-6">
      {message && !message.ok ? (
        <p className="text-sm text-red-600">{message.error}</p>
      ) : null}

      <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
        <div>
          <label className="block text-sm font-medium text-zinc-800">
            Old URL / source path
          </label>
          <input
            value={values.sourcePath}
            onChange={(e) =>
              setValues((v) => ({ ...v, sourcePath: e.target.value }))
            }
            className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            placeholder="/old-slug/"
            required
          />
          <p className="mt-1 text-xs text-zinc-500">
            The path that no longer exists. Full URLs are reduced to their path;
            <code className="mx-1 rounded bg-zinc-100 px-1">.html</code>,
            <code className="mx-1 rounded bg-zinc-100 px-1">.php</code>, and
            trailing slashes are ignored when matching.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-800">
            Destination
          </label>
          <input
            value={values.destination}
            onChange={(e) =>
              setValues((v) => ({ ...v, destination: e.target.value }))
            }
            className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            placeholder="/new-slug/ or https://example.com/page"
            required
          />
          <p className="mt-1 text-xs text-zinc-500">
            Use an internal path (starts with <code>/</code>) or a full external
            URL.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-zinc-800">
              Redirect type
            </label>
            <select
              value={values.statusCode}
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  statusCode: Number(e.target.value),
                }))
              }
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm font-medium text-zinc-800">
              <input
                type="checkbox"
                checked={values.isActive}
                onChange={(e) =>
                  setValues((v) => ({ ...v, isActive: e.target.checked }))
                }
                className="h-4 w-4 rounded border-zinc-300"
              />
              Active
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-800">
            Note <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <input
            value={values.note}
            onChange={(e) => setValues((v) => ({ ...v, note: e.target.value }))}
            className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            placeholder="e.g. Migrated from legacy site"
            maxLength={300}
          />
        </div>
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
          onClick={() => router.push("/admin/url-redirects")}
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
