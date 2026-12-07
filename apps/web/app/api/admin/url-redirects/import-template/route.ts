import { NextResponse } from "next/server";
import { canAccessSectionForUser, getApiUser } from "@/modules/auth";
import { toCsv } from "@/lib/admin/csv";
import { URL_REDIRECT_IMPORT_COLUMNS } from "@/lib/admin/url-redirect-import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Header-only CSV template for the URL Redirect bulk importer. */
export async function GET() {
  const user = await getApiUser();
  if (!user || !(await canAccessSectionForUser(user, "general"))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const csv = toCsv<Record<string, never>>(
    [],
    URL_REDIRECT_IMPORT_COLUMNS.map((col) => ({ key: col.header, label: col.header })),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      'Content-Disposition': 'attachment; filename="url-redirects-import-template.csv"',
      "Cache-Control": "no-store",
    },
  });
}
