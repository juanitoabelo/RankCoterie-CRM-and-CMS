import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSection } from "@/modules/auth";
import { getCrmAccessForUser } from "@/modules/crm/access";
import { listConversations } from "@/modules/live-chat/chat";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata = { title: "Chat conversations | Admin" };

export default async function ChatConversationsPage() {
  const user = await requireSection("crm");
  const access = await getCrmAccessForUser(user);
  if (!access.isAdmin) redirect("/admin/crm?error=Only+CRM+admins+can+manage+live+chat.");

  const conversations = await listConversations();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-zinc-500"><Link href="/admin/live-chat" className="hover:underline">Admin / CRM / Live chat</Link> / Conversations</p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900">Chat conversations</h1>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white">
        {conversations.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">No conversations yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-200">
            {conversations.map((c) => (
              <li key={c.id} className="p-4">
                <Link href={`/admin/live-chat/conversations/${c.id}`} className="block hover:bg-zinc-50">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-zinc-900">{c.visitorName || c.visitorEmail || "Visitor"}</p>
                      <p className="text-xs text-zinc-500">{c.visitorEmail} · {c.messageCount} messages · {c.status}</p>
                      {c.lastMessage ? <p className="mt-1 text-sm text-zinc-700 line-clamp-1">{c.lastMessage}</p> : null}
                    </div>
                    <span className="text-xs text-zinc-400">{new Date(c.lastMessageAt).toLocaleString()}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}