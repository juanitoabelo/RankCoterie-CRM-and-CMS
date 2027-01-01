import { randomUUID } from "node:crypto";

import { prisma, TENANT_ID } from "@/modules/shared";
import { captureLead } from "@/modules/leads/capture";
import { applyLeadAutomation } from "@/modules/crm/automation";
import { notifyCrmUser } from "@/modules/crm/notifications";
import { generateAiText } from "@/modules/ai/client";
import { getLiveChatSettings } from "./settings";
import { buildBotSystemPrompt, formatBotTranscript, matchesHandoffKeywords } from "./bot-helpers";

export type ChatSender = "VISITOR" | "STAFF" | "BOT";

export type ChatMessageView = {
  id: string;
  sender: ChatSender;
  body: string;
  createdAt: string;
};

export type ChatConversationSummary = {
  id: string;
  visitorName: string | null;
  visitorEmail: string | null;
  status: string;
  leadId: string | null;
  assignedToId: string | null;
  lastMessageAt: string;
  createdAt: string;
  messageCount: number;
  lastMessage: string | null;
};

async function notifyStaff(title: string, body: string, link: string): Promise<void> {
  const staff = await prisma.user.findMany({
    where: {
      tenantId: TENANT_ID,
      active: true,
      roles: { some: { role: { in: ["ADMIN", "SUPER_ADMIN"] } } },
    },
    select: { id: true },
  });
  await Promise.all(staff.map((user) => notifyCrmUser({ userId: user.id, type: "CHAT_MESSAGE", title, body, link })));
}

export async function startConversation(input: {
  name: string;
  email: string;
  phone?: string;
  message: string;
  source?: string;
}): Promise<{ conversationId: string; visitorToken: string; leadId: string | null }> {
  const name = input.name.trim().slice(0, 200);
  const email = input.email.trim().slice(0, 200);
  const phone = input.phone?.trim() || "";
  const message = input.message.trim().slice(0, 4000);
  const visitorToken = randomUUID();

  // Create a CRM lead so the message is tracked like other captures.
  let leadId: string | null = null;
  try {
    const result = await captureLead({
      tenantId: TENANT_ID,
      name,
      email,
      phone,
      message,
      source: input.source ?? "live-chat",
    });
    leadId = result.lead.id;
    await applyLeadAutomation(leadId, { autoAssign: true });
  } catch {
    leadId = null;
  }

  const conversation = await prisma.chatConversation.create({
    data: {
      tenantId: TENANT_ID,
      visitorName: name || null,
      visitorEmail: email || null,
      visitorToken,
      status: "OPEN",
      leadId,
      lastMessageAt: new Date(),
    },
  });

  await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      sender: "VISITOR",
      body: message,
    },
  });

  const link = `/admin/live-chat/conversations/${conversation.id}`;
  await notifyStaff("New chat message", `${name || email}: ${message.slice(0, 120)}`, link);

  return { conversationId: conversation.id, visitorToken, leadId };
}

export async function appendVisitorMessage(input: {
  conversationId: string;
  visitorToken: string;
  body: string;
}): Promise<ChatMessageView | null> {
  const conversation = await prisma.chatConversation.findFirst({
    where: { id: input.conversationId, visitorToken: input.visitorToken },
  });
  if (!conversation || conversation.status === "CLOSED") return null;

  const body = input.body.trim().slice(0, 4000);
  if (!body) return null;

  const msg = await prisma.chatMessage.create({
    data: { conversationId: conversation.id, sender: "VISITOR", body },
  });
  await prisma.chatConversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: new Date() },
  });

  const link = `/admin/live-chat/conversations/${conversation.id}`;
  await notifyStaff(
    "New chat message",
    `${conversation.visitorName || conversation.visitorEmail || "Visitor"}: ${body.slice(0, 120)}`,
    link,
  );

  return { id: msg.id, sender: "VISITOR", body: msg.body, createdAt: msg.createdAt.toISOString() };
}

export async function appendStaffReply(input: {
  conversationId: string;
  userId: string;
  body: string;
}): Promise<ChatMessageView | null> {
  const conversation = await prisma.chatConversation.findFirst({
    where: { id: input.conversationId, tenantId: TENANT_ID },
  });
  if (!conversation) return null;

  const body = input.body.trim().slice(0, 4000);
  if (!body) return null;

  const msg = await prisma.chatMessage.create({
    data: { conversationId: conversation.id, sender: "STAFF", senderUserId: input.userId, body },
  });
  await prisma.chatConversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: new Date() },
  });
  return { id: msg.id, sender: "STAFF", body: msg.body, createdAt: msg.createdAt.toISOString() };
}

export async function getVisitorMessages(input: {
  conversationId: string;
  visitorToken: string;
  since?: string;
}): Promise<ChatMessageView[] | null> {
  const conversation = await prisma.chatConversation.findFirst({
    where: { id: input.conversationId, visitorToken: input.visitorToken },
  });
  if (!conversation) return null;

  const where: { conversationId: string; createdAt?: { gt: Date } } = { conversationId: conversation.id };
  if (input.since) {
    const d = new Date(input.since);
    if (!Number.isNaN(d.getTime())) where.createdAt = { gt: d };
  }
  const msgs = await prisma.chatMessage.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });
  return msgs.map((m) => ({ id: m.id, sender: m.sender as ChatSender, body: m.body, createdAt: m.createdAt.toISOString() }));
}

export async function getAdminMessages(input: {
  conversationId: string;
  since?: string;
}): Promise<ChatMessageView[] | null> {
  const conversation = await prisma.chatConversation.findFirst({
    where: { id: input.conversationId, tenantId: TENANT_ID },
  });
  if (!conversation) return null;

  const where: { conversationId: string; createdAt?: { gt: Date } } = { conversationId: conversation.id };
  if (input.since) {
    const d = new Date(input.since);
    if (!Number.isNaN(d.getTime())) where.createdAt = { gt: d };
  }
  const msgs = await prisma.chatMessage.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });
  return msgs.map((m) => ({ id: m.id, sender: m.sender as ChatSender, body: m.body, createdAt: m.createdAt.toISOString() }));
}

export async function listConversations(): Promise<ChatConversationSummary[]> {
  const convs = await prisma.chatConversation.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: { lastMessageAt: "desc" },
    take: 100,
    include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const counts = await prisma.chatMessage.groupBy({
    by: ["conversationId"],
    _count: { _all: true },
  });
  const countMap = new Map(counts.map((c) => [c.conversationId, c._count._all]));
  return convs.map((c) => ({
    id: c.id,
    visitorName: c.visitorName,
    visitorEmail: c.visitorEmail,
    status: c.status,
    leadId: c.leadId,
    assignedToId: c.assignedToId,
    lastMessageAt: c.lastMessageAt.toISOString(),
    createdAt: c.createdAt.toISOString(),
    messageCount: countMap.get(c.id) ?? 0,
    lastMessage: c.messages[0]?.body ?? null,
  }));
}

export async function getConversation(id: string) {
  return prisma.chatConversation.findFirst({
    where: { id, tenantId: TENANT_ID },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
}

export async function closeConversation(id: string): Promise<boolean> {
  const result = await prisma.chatConversation.updateMany({
    where: { id, tenantId: TENANT_ID },
    data: { status: "CLOSED" },
  });
  return result.count > 0;
}

async function saveBotMessage(conversationId: string, body: string): Promise<void> {
  await prisma.chatMessage.create({
    data: { conversationId, sender: "BOT", body },
  });
  await prisma.chatConversation.update({
    where: { id: conversationId },
    data: { lastMessageAt: new Date() },
  });
}

/**
 * Generate one automatic reply for a conversation. Safe defaults:
 * - Does nothing when the bot is disabled or the conversation is closed.
 * - Replies only to the newest VISITOR message (no loop).
 * - Stops after the configured reply limit.
 * - Skips the AI and sends the fallback text when a handoff keyword matches.
 * - Falls back to a static message when the AI provider fails or is not configured.
 */
export async function generateBotReply(conversationId: string): Promise<void> {
  const settings = await getLiveChatSettings();
  if (!settings.botEnabled) return;

  const conversation = await prisma.chatConversation.findFirst({
    where: { id: conversationId, tenantId: TENANT_ID },
  });
  if (!conversation || conversation.status === "CLOSED") return;

  const recent = await prisma.chatMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const ordered = [...recent].reverse();
  const latest = ordered[ordered.length - 1];
  if (!latest || latest.sender !== "VISITOR") return;

  const botCount = await prisma.chatMessage.count({
    where: { conversationId: conversation.id, sender: "BOT" },
  });
  if (botCount >= settings.botMaxReplies) return;

  const fallback = settings.botFallbackText || "A team member will reply to you soon.";

  if (matchesHandoffKeywords(latest.body, settings.botHandoffKeywords)) {
    await saveBotMessage(conversation.id, fallback);
    return;
  }

  let reply = "";
  try {
    const result = await generateAiText({
      system: buildBotSystemPrompt(settings.botPrompt),
      user: formatBotTranscript(ordered),
      maxTokens: 300,
      temperature: 0.3,
      timeoutMs: 15000,
    });
    reply = result.text.trim().slice(0, 2000);
  } catch {
    reply = "";
  }

  await saveBotMessage(conversation.id, reply || fallback);
}