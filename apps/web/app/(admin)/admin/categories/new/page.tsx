import { prisma } from "@/modules/shared";
import { getCurrentUser } from "@/modules/auth";
import NewTopicForm from "./NewTopicForm";

export const revalidate = 0;

export default async function NewTopicPage() {
  const [users, currentUser] = await Promise.all([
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
    <div className="mx-auto max-w-4xl">
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/categories" className="hover:text-zinc-700">Topics</a> /{" "}
        <span className="text-zinc-700">Add New Topic</span>
      </p>
      <div className="flex items-start justify-between">
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900">Add New Topic</h1>
        <span className="text-xs text-zinc-400">Help with SEO (search engine optimization)</span>
      </div>

      <NewTopicForm authorOptions={authorOptions} defaultAuthor={defaultAuthor} />
    </div>
  );
}
