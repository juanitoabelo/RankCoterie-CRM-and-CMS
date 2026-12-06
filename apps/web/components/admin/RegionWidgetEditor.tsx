"use client";

import RichTextarea from "@/components/admin/RichTextarea";

export interface RegionWidgetDraft {
  id: string;
  title: string;
  tokenName: string;
  content: string;
}

function normalizedTokenName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function RegionWidgetTokenHelp({ widgets }: { widgets: RegionWidgetDraft[] }) {
  return (
    <details className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-3">
      <summary className="cursor-pointer text-xs font-medium text-zinc-700">
        Available Region Widget Tokens ({widgets.length})
      </summary>
      <ul className="mt-3 space-y-2 text-xs text-zinc-600">
        {widgets.length === 0 ? (
          <li>No Region Widgets have been added.</li>
        ) : (
          widgets.map((widget) => (
            <li key={widget.id}>
              <span className="mr-2">{widget.title || "Untitled widget"}</span>
              <code className="rounded bg-white px-1 py-0.5 font-mono text-zinc-800 ring-1 ring-zinc-200">
                {`{{ ${normalizedTokenName(widget.tokenName)} }}`}
              </code>
            </li>
          ))
        )}
      </ul>
    </details>
  );
}

export default function RegionWidgetEditor({
  widgets,
  onChange,
}: {
  widgets: RegionWidgetDraft[];
  onChange: (widgets: RegionWidgetDraft[]) => void;
}) {
  function updateWidget(id: string, updates: Partial<RegionWidgetDraft>) {
    onChange(widgets.map((widget) => widget.id === id ? { ...widget, ...updates } : widget));
  }

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <h2 className="text-base font-semibold text-zinc-900">Region Widget</h2>
      {widgets.map((widget) => (
        <div key={widget.id} className="space-y-3 border-t border-zinc-100 pt-4">
          <label className="block text-sm font-medium text-zinc-800">
            Region Widget Title
            <input
              value={widget.title}
              onChange={(event) => updateWidget(widget.id, { title: event.target.value })}
              required
              maxLength={150}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm font-medium text-zinc-800">
            Token name
            <input
              value={widget.tokenName}
              onChange={(event) => updateWidget(widget.id, { tokenName: event.target.value })}
              required
              maxLength={80}
              placeholder="Thanksgiving"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs text-zinc-500">
            Token: <code className="font-mono text-zinc-800">{`{{ ${normalizedTokenName(widget.tokenName)} }}`}</code>
          </label>
          <label className="block text-sm font-medium text-zinc-800">Advanced Textarea</label>
          <RichTextarea
            name={`region-widget-${widget.id}`}
            label=""
            value={widget.content}
            onChange={(content) => updateWidget(widget.id, { content })}
            placeholder="Write reusable Region Widget content..."
          />
          <button
            type="button"
            onClick={() => onChange(widgets.filter((item) => item.id !== widget.id))}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Remove widget
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...widgets, { id: crypto.randomUUID(), title: "", tokenName: "", content: "" }])}
        className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
      >
        Add Region Widget
      </button>
    </section>
  );
}