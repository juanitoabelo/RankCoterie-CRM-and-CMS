import { notFound } from "next/navigation";
import { getSubTopic, getTopicOptions, getSectionOptions } from "../../actions";
import { listContentPageTemplatesAction } from "@/modules/content-page-template/actions";
import { getContentPageTemplateAssignment } from "@/modules/content-page-template";
import { prisma } from "@/modules/shared";
import { getCurrentUser } from "@/modules/auth";
import SubTopicEditForm from "./SubTopicEditForm";

export const revalidate = 0;

export default async function SubTopicEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const subtopic = await getSubTopic(id);
  if (!subtopic) return notFound();

  const [topicOptions, sectionOptions, contentPageTemplates, assignment, users, currentUser] =
    await Promise.all([
      getTopicOptions(),
      getSectionOptions(),
      listContentPageTemplatesAction("subtopic"),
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
    <SubTopicEditForm
      subtopic={subtopic}
      topicOptions={topicOptions}
      sectionOptions={sectionOptions}
      contentPageTemplates={contentPageTemplates}
      assignedContentPageTemplateId={assignment?.contentPageTemplateId ?? null}
      authorOptions={authorOptions}
      defaultAuthor={defaultAuthor}
    />
  );
}
