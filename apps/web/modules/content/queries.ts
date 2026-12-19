/**
 * Content Module — Database Queries
 * 
 * All database queries for content operations (articles, categories, pages, sections, templates).
 */
import { prisma } from "@/lib/directory/prismaCatalog";
import { TENANT_ID } from "@/lib/tenant";
import type { Prisma } from "@prisma/client";
import type { 
  ContentFilter, 
  PaginatedContent, 
  ContentTemplateWithRelations,
  CategoryWithRelations,
  PageWithRelations,
  SectionWithRelations 
} from "./types";

const DEFAULT_PAGE_SIZE = 50;

// ============================================================================
// Articles / Templates
// ============================================================================

/** Fetch paginated articles/templates */
export async function getArticles(filter: ContentFilter = {}): Promise<PaginatedContent<ContentTemplateWithRelations>> {
  const { status = "ALL", categoryId, search, page = 1, pageSize = DEFAULT_PAGE_SIZE } = filter;
  const skip = (page - 1) * pageSize;
  
  const where: Record<string, unknown> = { tenantId: TENANT_ID };
  if (status !== "ALL") where.status = status;
  if (categoryId) where.categoryId = categoryId;
  if (search) where.title = { contains: search, mode: "insensitive" };
  
  const [items, total] = await Promise.all([
    prisma.contentTemplate.findMany({
      where,
      include: { category: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.contentTemplate.count({ where }),
  ]);

  return { items: items as ContentTemplateWithRelations[], total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

/** Fetch articles for admin — includes variants and category for display */
const ARTICLE_SORTABLE = [
  "title",
  "slug",
  "status",
  "author",
  "updatedAt",
  "createdAt",
] as const;

export type AdminArticleListFilter = {
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
  dir?: "asc" | "desc";
};

/**
 * Paginated admin article list. Search, sort and paging all run in the
 * database, and the projection drops `body`/SEO blobs — only the columns the
 * table renders are transferred.
 */
export async function getArticlesForAdmin(filter: AdminArticleListFilter = {}) {
  const { q = "", page = 1, pageSize = 25, sort = "", dir = "asc" } = filter;
  const where: Record<string, unknown> = { tenantId: TENANT_ID };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
    ];
  }

  const field = (ARTICLE_SORTABLE as readonly string[]).includes(sort)
    ? sort
    : null;
  const orderBy: Prisma.ContentTemplateOrderByWithRelationInput[] = field
    ? ([{ [field]: dir }, { id: "asc" }] as Prisma.ContentTemplateOrderByWithRelationInput[])
    : [{ status: "asc" }, { updatedAt: "desc" }];

  const [items, total] = await Promise.all([
    prisma.contentTemplate.findMany({
      where,
      orderBy,
      skip: (Math.max(1, page) - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        updatedAt: true,
        category: { select: { title: true } },
        _count: { select: { variants: true } },
      },
    }),
    prisma.contentTemplate.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Fetch a single article by ID */
export async function getArticleById(id: string) {
  return prisma.contentTemplate.findUnique({
    where: { id },
    include: { category: true },
  });
}

/** Active staff users who can be assigned as an article author. */
export async function getArticleAuthorOptions() {
  return prisma.user.findMany({
    where: {
      tenantId: TENANT_ID,
      active: true,
      roles: { some: { role: { in: ["SUPER_ADMIN", "ADMIN", "EDITOR", "MARKETING"] } } },
    },
    select: { id: true, firstName: true, lastName: true, email: true },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }, { email: "asc" }],
  });
}

/** Fetch article edit data — includes variants, categories, tags, authors, and regions */
export async function getArticleEditData(id: string) {
  const [article, categories, regions, authors, tags] = await Promise.all([
    prisma.contentTemplate.findUnique({
      where: { id, tenantId: TENANT_ID },
      include: {
        variants: { select: { id: true, regionId: true, status: true } },
        categories: { select: { categoryId: true } },
        tagLinks: { select: { tag: { select: { id: true, name: true } } } },
      },
    }),
    prisma.category.findMany({ orderBy: { slug: "asc" } }),
    prisma.region.findMany({ orderBy: [{ priority: "asc" }, { id: "asc" }] }),
    getArticleAuthorOptions(),
    prisma.articleTag.findMany({
      where: { tenantId: TENANT_ID },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { article, categories, regions, authors, tags };
}

/** Fetch data for the new article page — categories for the category picker. */
export async function getArticleCreateData() {
  const [categories, authors, tags] = await Promise.all([
    prisma.category.findMany({ orderBy: { slug: "asc" } }),
    getArticleAuthorOptions(),
    prisma.articleTag.findMany({
      where: { tenantId: TENANT_ID },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { categories, authors, tags };
}

/** Fetch a small set of article data for single-template visual previews. */
export async function getArticlePreviewOptions() {
  return prisma.contentTemplate.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    take: 30,
    select: {
      id: true,
      title: true,
      slug: true,
      body: true,
      metaDesc: true,
      seoTitle: true,
      focusKeyphrase: true,
      ogImage: true,
      author: true,
      createdAt: true,
      publishedAt: true,
      category: { select: { slug: true, title: true } },
      featuredImage: { select: { id: true, alt: true, caption: true } },
    },
  });
}

// ============================================================================
// Categories
// ============================================================================

/** Fetch all categories */
export async function getCategories(): Promise<CategoryWithRelations[]> {
  return prisma.category.findMany({
    where: { tenantId: TENANT_ID },
    include: { 
      parent: { select: { slug: true } },
      _count: { select: { listingCategories: true, children: true } },
    },
    orderBy: { title: "asc" },
  }) as unknown as Promise<CategoryWithRelations[]>;
}

/** Fetch a single category by ID */
export async function getCategoryById(id: string) {
  return prisma.category.findUnique({
    where: { id },
    include: { parent: true, children: true },
  });
}

/** Fetch categories for admin — includes parent info */
export async function getCategoriesForAdmin() {
  return prisma.category.findMany({
    orderBy: [{ status: "asc" }, { slug: "asc" }],
    include: { parent: { select: { id: true, title: true } } },
  });
}

/** Fetch category edit data — includes all categories for parent dropdown */
export async function getCategoryEditData(id: string) {
  const [category, allCategories] = await Promise.all([
    prisma.category.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { slug: "asc" } }),
  ]);
  return { category, allCategories };
}

// ============================================================================
// Pages
// ============================================================================

/** Fetch all pages */
export async function getPages(): Promise<PageWithRelations[]> {
  return prisma.page.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: { createdAt: "desc" },
  }) as Promise<PageWithRelations[]>;
}

/** Fetch a single page by ID */
export async function getPageById(id: string) {
  return prisma.page.findUnique({
    where: { id },
    include: { revisions: true },
  });
}

// ============================================================================
// Sections
// ============================================================================

/** Fetch all sections */
export async function getSections(): Promise<SectionWithRelations[]> {
  return prisma.section.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: { order: "asc" },
  }) as Promise<SectionWithRelations[]>;
}

/** Fetch a single section by ID */
export async function getSectionById(id: string) {
  return prisma.section.findUnique({
    where: { id },
  });
}
