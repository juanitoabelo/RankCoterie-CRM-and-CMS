import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSection } from "@/modules/auth";
import { getCrmAccessForUser } from "@/modules/crm/access";
import { getConversation } from "@/modules/live-chat/chat";
import { replyToConversation, closeConversationAction } from "@/modules/live-chat/actions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ChatConversationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireSection("crm");
  const access = await getCrmAccessForUser(user);
  if (!access.isAdmin) redirect("/admin/crm?error=Only+CRM+admins+can+manage+live+chat.");

  const { id } = await params;
  const conversation = await getConversation(id);
  if (!conversation) redirect("/admin/live-chat/conversations");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-zinc-500">
          <Link href="/admin/live-chat/conversations" className="hover:underline">Admin / CRM / Live chat / Conversations</Link>
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900">
          {conversation.visitorName || conversation.visitorEmail || "Visitor"}
        </h1>
        <p className="text-sm text-zinc-500">{conversation.visitorEmail} · {conversation.status}</p>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-4">
        <div className="space-y-3">
          {conversation.messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                m.sender === "VISITOR" ? "bg-zinc-100 text-zinc-900" : "ml-auto bg-blue-600 text-white"
              }`}
            >
              {m.sender === "BOT" ? (
                <p className="mb-1 text-[10px] font-medium uppercase tracking-wide opacity-70">Bot</p>
              ) : null}
              <p className="whitespace-pre-wrap">{m.body}</p>
              <p className="mt-1 text-[10px] opacity-70">{new Date(m.createdAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </section>

      {conversation.status === "OPEN" ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-4">
          <form action={replyToConversation.bind(null, id)} className="grid gap-3">
            <textarea name="body" rows={3} required className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" placeholder="Reply…" />
            <div className="flex gap-2">
              <button className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">Send reply</button>
            </div>
          </form>
          <form action={closeConversationAction.bind(null, id)} className="mt-3">
            <button className="text-sm text-red-600 hover:underline">Close conversation</button>
          </form>
        </section>
      ) : null}
    </div>
  );
}