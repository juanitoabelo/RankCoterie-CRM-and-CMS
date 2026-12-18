"use client";

import { useState } from "react";
import RichTextEditor from "@/components/admin/page-builder/RichTextEditor";
import { crmDealEmailForm } from "@/modules/crm/actions";

type ConnectionOption = {
  id: string;
  email: string;
  provider: string;
};

type UploadedAttachment = {
  id: string;
  filename: string;
  size: number;
};

const fieldCls = "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm sm:col-span-2";

export default function CrmDealEmailForm({
  dealId,
  returnTo,
  contactEmail,
  connections,
}: {
  dealId: string;
  returnTo: string;
  contactEmail: string;
  connections: ConnectionOption[];
}) {
  const [bodyHtml, setBodyHtml] = useState("");
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of files) {
        const data = new FormData();
        data.append("dealId", dealId);
        data.append("file", file);
        const response = await fetch("/api/crm/attachments/", { method: "POST", body: data });
        const payload = (await response.json().catch(() => ({}))) as {
          id?: string;
          filename?: string;
          error?: string;
        };
        if (!response.ok || !payload.id) {
          throw new Error(payload.error ?? `Upload failed: ${file.name}`);
        }
        setAttachments((current) => [
          ...current,
          { id: payload.id as string, filename: payload.filename ?? file.name, size: file.size },
        ]);
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      input.value = "";
      setUploading(false);
    }
  }

  function removeAttachment(id: string) {
    setAttachments((current) => current.filter((item) => item.id !== id));
  }

  return (
    <form action={crmDealEmailForm} className="mt-3 grid gap-2 sm:grid-cols-2">
      <input type="hidden" name="dealId" value={dealId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <input type="hidden" name="bodyHtml" value={bodyHtml} />
      {attachments.map((attachment) => (
        <input key={attachment.id} type="hidden" name="attachmentIds" value={attachment.id} />
      ))}

      <select name="connectionId" required className="rounded-lg border border-zinc-300 px-2 py-1.5 text-sm sm:col-span-2">
        <option value="">Choose a connected mailbox</option>
        {connections.map((connection) => (
          <option key={connection.id} value={connection.id}>
            {connection.email} ({connection.provider})
          </option>
        ))}
      </select>
      <input
        name="toEmail"
        type="email"
        required
        defaultValue={contactEmail}
        placeholder="Recipient email"
        className={fieldCls}
      />
      <input name="subject" required placeholder="Subject" className={fieldCls} />

      <div className="sm:col-span-2">
        <span className="text-xs text-zinc-500">Message</span>
        <div className="mt-1">
          <RichTextEditor
            value={bodyHtml}
            onChange={setBodyHtml}
            placeholder="Write your email…"
            minHeight={200}
          />
        </div>
      </div>

      <div className="sm:col-span-2">
        <span className="text-xs text-zinc-500">Attachments</span>
        <input
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx,image/*"
          onChange={onFilesSelected}
          disabled={uploading}
          className="mt-1 block w-full text-sm text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-900 file:px-3 file:py-1.5 file:text-sm file:text-white disabled:opacity-50"
        />
        {uploading && <p className="mt-1 text-xs text-zinc-500">Uploading…</p>}
        {attachments.length > 0 && (
          <ul className="mt-2 space-y-1">
            {attachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm"
              >
                <span className="min-w-0 truncate text-zinc-700">
                  {attachment.filename}{" "}
                  <span className="text-xs text-zinc-400">
                    ({(attachment.size / 1024).toFixed(0)} KB)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => removeAttachment(attachment.id)}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>

      <button
        disabled={uploading}
        className="rounded-lg bg-zinc-900 px-4 py-1.5 text-sm text-white sm:col-span-2 disabled:opacity-50"
      >
        Send email
      </button>
    </form>
  );
}
