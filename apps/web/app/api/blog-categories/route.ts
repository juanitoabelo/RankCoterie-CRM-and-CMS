import { NextResponse } from "next/server";
import { prisma, TENANT_ID } from "@/modules/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [categories, articles] = await Promise.all([
      prisma.category.findMany({
        where: { tenantId: TENANT_ID, status: "LIVE" },
        select: { id: true, title: true, slug: true },
        orderBy: { title: "asc" },
      }),
      prisma.contentTemplate.findMany({
        where: { tenantId: TENANT_ID, status: "LIVE", slug: { not: "" } },
        select: {
          categoryId: true,
          categories: { select: { categoryId: true } },
        },
      }),
    ]);

    const counts = new Map<string, number>();
    for (const article of articles) {
      const ids = new Set<string>();
      if (article.categoryId) ids.add(article.categoryId);
      for (const link of article.categories) ids.add(link.categoryId);
      for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    }

    const rows = categories.map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      articleCount: counts.get(c.id) ?? 0,
    }));

    return NextResponse.json(rows);
  } catch (e) {
    console.error("Failed to load blog categories:", e);
    return NextResponse.json({ error: "Failed to load blog categories." }, { status: 500 });
  }
}
