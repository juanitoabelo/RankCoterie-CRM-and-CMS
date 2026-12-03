"use client";

import { useState } from "react";

export interface GeoFaqItemInput {
  q: string;
  a: string;
}

const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";

export default function FaqEditor({
  prefix,
  items,
  onChange,
}: {
  prefix: string;
  items: GeoFaqItemInput[];
  onChange: (items: GeoFaqItemInput[]) => void;
}) {
  const [open, setOpen] = useState(false);

  function update(index: number, patch: Partial<GeoFaqItemInput>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left text-sm font-medium text-zinc-800"
      >
        <span>FAQ for this page {items.length > 0 ? `(${items.length})` : ""}</span>
        <span className="text-xs font-normal text-zinc-500">{open ? "Hide" : "Show"} Q&amp;A editor</span>
      </button>
      <p className="mt-1 text-xs text-zinc-500">
        Questions appear in the “Category FAQ” block and FAQPage schema on the matching state or city page.
      </p>
      <input type="hidden" name={`${prefix}_count`} value={items.length} />
      <div className={open ? "mt-3 space-y-3" : "hidden"}>
        {items.map((item, index) => (
          <div key={index} className="space-y-2 rounded-lg border border-zinc-200 bg-white p-3">
            <label className="block text-xs font-medium text-zinc-700">
              Question {index + 1}
              <input
                name={`${prefix}_q_${index}`}
                value={item.q}
                onChange={(e) => update(index, { q: e.target.value })}
                placeholder="e.g. How do I choose a program in {{region}}?"
                className={inputCls}
              />
            </label>
            <label className="block text-xs font-medium text-zinc-700">
              Answer {index + 1}
              <textarea
                name={`${prefix}_a_${index}`}
                value={item.a}
                onChange={(e) => update(index, { a: e.target.value })}
                placeholder="Plain text or HTML; tokens are rendered per page."
                rows={3}
                className={inputCls}
              />
            </label>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="text-xs text-red-600 hover:underline"
            >
              Remove question
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...items, { q: "", a: "" }])}
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        >
          + Add question
        </button>
      </div>
    </div>
  );
}
