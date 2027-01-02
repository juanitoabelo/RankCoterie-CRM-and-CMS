"use client";

import { useState } from "react";
import MediaLibraryPicker from "@/components/admin/page-builder/MediaLibraryPicker";

export default function LiveChatLogoField({
  name,
  defaultValue,
  maxLength,
}: {
  name: string;
  defaultValue: string;
  maxLength: number;
}) {
  const [value, setValue] = useState(defaultValue);

  return (
    <div className="mt-1 space-y-2">
      <input type="hidden" name={name} value={value} />
      <input
        type="text"
        value={value}
        maxLength={maxLength}
        placeholder="Enter a URL or select from media library"
        onChange={(e) => setValue(e.target.value)}
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
      />
      <MediaLibraryPicker value={value} onChange={setValue} label="" fullPreview />
    </div>
  );
}
