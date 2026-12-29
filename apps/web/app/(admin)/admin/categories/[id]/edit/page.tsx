import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { getCategory, getCategoryOptions } from "../../actions";
import { prisma } from "@/modules/shared";
import { TENANT_ID } from "@/modules/shared";
import { getCurrentUser } from "@/modules/auth";
import { listContentPageTemplatesAction } from "@/modules/content-page-template/actions";
import { getContentPageTemplateAssignment } from "@/modules/content-page-template";
import TopicEditForm from "./TopicEditForm";

type TopicSection = { title: string; content: string };

/**
 * `sections` is a JSON column, so Prisma hands back `JsonValue`. Narrow it to
 * the shape the form renders, dropping any malformed entry rather than letting
 * it crash the page.
 */
function toSections(value: Prisma.JsonValue | null): TopicSection[] | null {
  if (!Array.isArray(value)) return null;
  const sections = value.filter((entry): entry is TopicSection => {
    if (typeof entry !== "object" || entry === null) return false;
    const { title, content } = entry as { title?: unknown; content?: unknown };
    return typeof title === "string" && typeof content === "string";
  });
  return sections.length > 0 ? sections : null;
}

export const revalidate = 0;

export default async function TopicEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const category = await getCategory(id);
  if (!category) return notFound();

  const [allCategories, geoCategoryOptions] = await Promise.all([
    prisma.category.findMany({
      where: { tenantId: TENANT_ID },
      orderBy: { title: "asc" },
      select: { id: true, title: true, slug: true },
    }),
    prisma.category.findMany({
      where: { tenantId: TENANT_ID },
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  const [contentPageTemplates, assignment, users, currentUser] = await Promise.all([
    listContentPageTemplatesAction("topic"),
    getContentPageTemplateAssignment(id),
    prisma.user.findMany({
      where: { active: true },
      select: { firstName: true, lastName: true, email: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      take: 500,
    }),
    getCurrentUser(),
  ]);
  const authorOptions = users.map((u) => ({
    label: `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.email,
  }));
  const defaultAuthor = currentUser
    ? `${currentUser.firstName ?? ""} ${currentUser.lastName ?? ""}`.trim() || currentUser.email
    : "";

  return (
    <TopicEditForm
      category={{ ...category, sections: toSections(category.sections) }}
      allCategories={allCategories}
      geoCategoryOptions={geoCategoryOptions}
      contentPageTemplates={contentPageTemplates}
      assignedContentPageTemplateId={assignment?.contentPageTemplateId ?? null}
      authorOptions={authorOptions}
      defaultAuthor={defaultAuthor}
    />
  );
}
