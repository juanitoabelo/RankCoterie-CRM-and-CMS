"use client";

import { useState } from "react";
import AdvancedTextarea from "@/components/admin/AdvancedTextarea";

const CUSTOM_FIELD_TYPES = ["text", "textarea", "number", "date", "yesno", "select"] as const;

const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm";
const selectCls = "mt-1 w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-sm";

/** Create a new custom lead intake field with a typed value editor. */
export default function LeadNewCustomField() {
  const [type, setType] = useState<string>("text");
  const [value, setValue] = useState("");

  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        <input name="newCustomKey" placeholder="New field name" className={inputCls} />
        <select
          name="newCustomType"
          value={type}
          onChange={(event) => setType(event.target.value)}
          className={selectCls}
        >
          {CUSTOM_FIELD_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <input name="newCustomOptions" placeholder="Options (comma separated, for select)" className={inputCls} />
      {type === "textarea" ? (
        <div className="mt-1">
          <AdvancedTextarea
            name="newCustomValue"
            value={value}
            onChange={setValue}
            placeholder="New field value"
            minRows={3}
            maxRows={16}
          />
        </div>
      ) : type === "yesno" ? (
        <select
          name="newCustomValue"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={selectCls}
        >
          <option value="">— select —</option>
          <option value="1">Yes</option>
          <option value="0">No</option>
        </select>
      ) : (
        <input
          type={type === "number" ? "number" : type === "date" ? "date" : "text"}
          name="newCustomValue"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="New field value"
          className={inputCls}
        />
      )}
    </>
  );
}
