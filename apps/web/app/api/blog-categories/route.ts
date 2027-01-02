import { NextResponse } from "next/server";
import { prisma, TENANT_ID } from "@/modules/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CategoryRow = { id: string; title: string; slug: string; count: number };

function emptyResult() {
  return NextResponse.json([]);
}

async function loadArticleCategories(): Promise<CategoryRow[]> {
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

  return categories.map((c) => ({
    id: c.id,
    title: c.title,
    slug: c.slug,
    count: counts.get(c.id) ?? 0,
  }));
}

async function loadProductCategories(): Promise<CategoryRow[]> {
  const [categories, products] = await Promise.all([
    prisma.productCategory.findMany({
      where: { tenantId: TENANT_ID, isActive: true },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { tenantId: TENANT_ID, status: "PUBLISHED", visibility: "PUBLIC" },
      select: { categories: { select: { categoryId: true } } },
    }),
  ]);

  const counts = new Map<string, number>();
  for (const product of products) {
    const ids = new Set(product.categories.map((link) => link.categoryId));
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  return categories.map((c) => ({
    id: c.id,
    title: c.name,
    slug: c.slug,
    count: counts.get(c.id) ?? 0,
  }));
}

async function loadListingCategories(): Promise<CategoryRow[]> {
  const [categories, listings] = await Promise.all([
    prisma.category.findMany({
      where: { tenantId: TENANT_ID, status: "LIVE" },
      select: { id: true, title: true, slug: true },
      orderBy: { title: "asc" },
    }),
    prisma.listing.findMany({
      where: { tenantId: TENANT_ID, status: "LIVE", isLandingPage: false },
      select: { categories: { select: { categoryId: true } } },
    }),
  ]);

  const counts = new Map<string, number>();
  for (const listing of listings) {
    const ids = new Set(listing.categories.map((link) => link.categoryId));
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  return categories.map((c) => ({
    id: c.id,
    title: c.title,
    slug: c.slug,
    count: counts.get(c.id) ?? 0,
  }));
}

async function loadCustomPostCategories(postTypeId: string): Promise<CategoryRow[]> {
  if (!postTypeId) return [];

  const [terms, posts] = await Promise.all([
    prisma.customPostTerm.findMany({
      where: { tenantId: TENANT_ID, postTypeId, taxonomy: "category" },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.customPost.findMany({
      where: { tenantId: TENANT_ID, postTypeId, status: "PUBLISHED" },
      select: { customTermId: true },
    }),
  ]);

  const counts = new Map<string, number>();
  for (const post of posts) {
    if (!post.customTermId) continue;
    counts.set(post.customTermId, (counts.get(post.customTermId) ?? 0) + 1);
  }

  return terms.map((term) => ({
    id: term.id,
    title: term.name,
    slug: term.slug,
    count: counts.get(term.id) ?? 0,
  }));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const source = searchParams.get("source") ?? "articles";
  const postTypeId = searchParams.get("postTypeId") ?? "";

  try {
    switch (source) {
      case "products":
        return NextResponse.json(await loadProductCategories());
      case "listings":
        return NextResponse.json(await loadListingCategories());
      case "customPosts":
        return NextResponse.json(await loadCustomPostCategories(postTypeId));
      case "articles":
        return NextResponse.json(await loadArticleCategories());
      default:
        return emptyResult();
    }
  } catch (e) {
    console.error("Failed to load categories:", e);
    return NextResponse.json({ error: "Failed to load categories." }, { status: 500 });
  }
}
