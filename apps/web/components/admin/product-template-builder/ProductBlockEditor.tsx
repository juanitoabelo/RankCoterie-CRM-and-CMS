"use client";

import { useState } from "react";
import type { Block } from "@/lib/page-builder/types";
import type { ProductTemplateTab } from "@/lib/product-template/types";
import { productBlockSettings } from "@/lib/product-template/serialization";
import { productBindingTargets, type ProductBindingField } from "@/lib/product-template/bindings";
import SchemaStyleTab from "@/components/admin/page-builder/SchemaStyleTab";
import BlockAdvancedTab from "@/components/admin/page-builder/BlockAdvancedTab";
import { StyleGuideEditor } from "@/components/admin/page-builder/settings";
import type { StyleBreakpoints } from "@/lib/page-builder/types";

const INPUT_CLS = "mt-1 w-full rounded border border-zinc-300 bg-white px-2 py-1.5 text-xs";

type TabKey = "content" | "style" | "advanced";

export default function ProductBlockEditor({
  block,
  productFields,
  onChange,
}: {
  block: Block;
  productFields: ProductBindingField[];
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("content");
  const props = block.props as Record<string, unknown>;
  const set = (patch: Record<string, unknown>) => onChange(patch);
  const bindings = (props.bindings ?? {}) as Record<string, string>;
  const bindingTargets = productBindingTargets(block.type);
  const settings = productBlockSettings(block.type);
  const tabs = (Array.isArray(props.tabs) ? props.tabs : []) as ProductTemplateTab[];

  const updateTab = (tabId: string, patch: Partial<ProductTemplateTab>) => {
    set({ tabs: tabs.map((tab) => (tab.id === tabId ? { ...tab, ...patch } : tab)) });
  };

  const addTab = () => {
    set({
      tabs: [...tabs, { id: crypto.randomUUID(), label: `Tab ${tabs.length + 1}`, content: "" }],
    });
  };

  const removeTab = (tabId: string) => {
    set({ tabs: tabs.filter((tab) => tab.id !== tabId) });
  };

  return (
    <div className="space-y-3">
      <div className="flex border-b border-zinc-200">
        {(["content", "style", "advanced"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-xs font-medium capitalize ${
              activeTab === tab
                ? "border-b-2 border-zinc-900 text-zinc-900"
                : "text-zinc-500 hover:text-zinc-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "content" && (
        <div className="space-y-3">
          {block.type === "productTitle" && (
            <label className="block text-xs text-zinc-600">
              Heading level
              <select
                value={String(props.level ?? 1)}
                onChange={(event) => set({ level: Number(event.target.value) })}
                className={INPUT_CLS}
              >
                {[1, 2, 3, 4, 5, 6].map((level) => (
                  <option key={level} value={level}>H{level}</option>
                ))}
              </select>
            </label>
          )}

          {block.type === "productTabs" && (
            <div className="space-y-3">
              {tabs.map((tab, index) => (
                <fieldset key={tab.id} className="space-y-2 rounded border border-zinc-200 p-2">
                  <legend className="px-1 text-xs font-medium">Tab {index + 1}</legend>
                  <label className="block text-xs text-zinc-600">
                    Label
                    <input
                      value={tab.label}
                      onChange={(event) => updateTab(tab.id, { label: event.target.value })}
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="block text-xs text-zinc-600">
                    Product data
                    <select
                      value={tab.binding ?? ""}
                      onChange={(event) =>
                        updateTab(tab.id, { binding: event.target.value || undefined })
                      }
                      className={INPUT_CLS}
                    >
                      <option value="">Use custom tab content</option>
                      {productFields.map((field) => (
                        <option key={field.key} value={field.key}>{field.label}</option>
                      ))}
                    </select>
                  </label>
                  {!tab.binding && (
                    <label className="block text-xs text-zinc-600">
                      Tab content
                      <textarea
                        value={tab.content ?? ""}
                        onChange={(event) => updateTab(tab.id, { content: event.target.value })}
                        rows={4}
                        className={INPUT_CLS}
                      />
                    </label>
                  )}
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTab(tab.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove tab
                    </button>
                  )}
                </fieldset>
              ))}
              <button
                type="button"
                onClick={addTab}
                className="w-full rounded border border-dashed border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                + Add product information tab
              </button>
            </div>
          )}

          {settings.map((setting) => {
            const value = props[setting.key] ?? setting.default;
            if (setting.type === "toggle") {
              return (
                <label key={setting.key} className="flex items-center justify-between gap-3 text-xs text-zinc-600">
                  {setting.label}
                  <input
                    type="checkbox"
                    checked={value === true || value === "true"}
                    onChange={(event) => set({ [setting.key]: event.target.checked })}
                  />
                </label>
              );
            }
            if (setting.type === "select") {
              return (
                <label key={setting.key} className="block text-xs text-zinc-600">
                  {setting.label}
                  <select
                    value={String(value ?? "")}
                    onChange={(event) => set({ [setting.key]: event.target.value })}
                    className={INPUT_CLS}
                  >
                    {setting.options?.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
              );
            }
            return (
              <label key={setting.key} className="block text-xs text-zinc-600">
                {setting.label}
                <input
                  type={setting.type === "number" ? "number" : "text"}
                  value={String(value ?? "")}
                  onChange={(event) =>
                    set({
                      [setting.key]:
                        setting.type === "number" ? Number(event.target.value) : event.target.value,
                    })
                  }
                  className={INPUT_CLS}
                />
              </label>
            );
          })}

          {bindingTargets.length > 0 && (
            <details className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3" open>
              <summary className="cursor-pointer text-xs font-semibold text-indigo-900">
                Product data bindings
              </summary>
              <p className="mt-2 text-[11px] text-zinc-600">
                Connect this block&apos;s content to data from the product shown on the page.
              </p>
              <div className="mt-3 space-y-2">
                {bindingTargets.map((target) => (
                  <label key={target.key} className="block text-[11px] font-medium text-zinc-700">
                    {target.label}
                    <select
                      value={bindings[target.key] ?? ""}
                      onChange={(event) => {
                        const next = { ...bindings };
                        if (event.target.value) next[target.key] = event.target.value;
                        else delete next[target.key];
                        set({ bindings: next });
                      }}
                      className={INPUT_CLS}
                    >
                      <option value="">Use default block content</option>
                      {productFields.map((field) => (
                        <option key={field.key} value={field.key}>{field.label}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </details>
          )}

          <p className="text-xs leading-relaxed text-zinc-500">
            This block automatically displays the matching product&apos;s data on its product page.
          </p>
        </div>
      )}

      {activeTab === "style" && (
        <div className="space-y-3">
          <SchemaStyleTab blockType={block.type} p={props} set={set} />
          <StyleGuideEditor
            style={props.style as StyleBreakpoints | undefined}
            onChange={(style) => set({ style })}
          />
        </div>
      )}

      {activeTab === "advanced" && (
        <BlockAdvancedTab props={props} set={set} />
      )}
    </div>
  );
}
