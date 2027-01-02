import { NextResponse } from "next/server";
import { prisma, TENANT_ID } from "@/modules/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await prisma.customPostType.findMany({
      where: { tenantId: TENANT_ID },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(rows);
  } catch (e) {
    console.error("Failed to load custom post types:", e);
    return NextResponse.json({ error: "Failed to load custom post types." }, { status: 500 });
  }
}
