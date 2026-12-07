import Link from "next/link";
import { createUrlRedirect } from "@/modules/url-redirects/actions";
import UrlRedirectForm from "../UrlRedirectForm";

export const revalidate = 0;

export default function NewUrlRedirectPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm text-zinc-500">
        Admin / <span className="text-zinc-700">System Tools</span> /{" "}
        <Link href="/admin/url-redirects" className="hover:text-zinc-700">URL Redirects</Link> /{" "}
        <span className="text-zinc-700">Add New</span>
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-zinc-900">
        Add New URL Redirect
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        Map an old URL to its new destination. Use 301 for permanent migrations.
      </p>
      <UrlRedirectForm submitLabel="Create Redirect" action={createUrlRedirect} />
    </div>
  );
}
