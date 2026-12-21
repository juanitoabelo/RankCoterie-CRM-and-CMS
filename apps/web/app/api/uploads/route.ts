import { NextResponse } from "next/server";
import { prisma } from "@/modules/shared";
import { canAccessAnySectionForUser, getApiUser } from "@/modules/auth";
import { TENANT_ID } from "@/modules/shared";
import { MAX_UPLOAD_BYTES, uploadSizeError } from "@/lib/upload-limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export async function POST(request: Request) {
  const user = await getApiUser();
  const uploadSections = ["pages", "templates", "widgets", "geoImages", "myCompany", "categories", "articles"];
  if (!user || !(await canAccessAnySectionForUser(user, uploadSections))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json({ error: "Unsupported file type." }, { status: 400 });
  }
  const sizeError = uploadSizeError(file.size);
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: sizeError ?? "File too large." }, { status: 413 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    const asset = await prisma.asset.create({
      data: {
        tenantId: TENANT_ID,
        kind: "image",
        mimeType: file.type,
        size: file.size,
        filename: file.name,
        bytes,
      },
    });
    return NextResponse.json({ url: `/api/assets/${asset.id}/` });
  } catch (e) {
    console.error("Failed to save asset:", e);
    return NextResponse.json({ error: "Failed to save asset." }, { status: 500 });
  }
}