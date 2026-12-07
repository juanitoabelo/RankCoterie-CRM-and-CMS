import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getUrlRedirect,
  updateUrlRedirect,
} from "@/modules/url-redirects/actions";
import UrlRedirectForm from "../../UrlRedirectForm";

export const revalidate = 0;

export default async function EditUrlRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const redirect = await getUrlRedirect(id);
  if (!redirect) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm text-zinc-500">
        Admin / <span className="text-zinc-700">System Tools</span> /{" "}
        <Link href="/admin/url-redirects" className="hover:text-zinc-700">URL Redirects</Link> /{" "}
        <span className="text-zinc-700">Edit</span>
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-zinc-900">
        Edit URL Redirect
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-zinc-800">
          {redirect.sourcePath}
        </code>{" "}
        &rarr; {redirect.destination}
      </p>
      <UrlRedirectForm
        submitLabel="Save Changes"
        action={updateUrlRedirect}
        initial={{
          id: redirect.id,
          sourcePath: redirect.sourcePath,
          destination: redirect.destination,
          statusCode: redirect.statusCode,
          note: redirect.note ?? "",
          isActive: redirect.isActive,
        }}
      />
    </div>
  );
}
