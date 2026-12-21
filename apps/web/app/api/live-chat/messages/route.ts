import { after, NextRequest, NextResponse } from "next/server";
import { rateLimitShared } from "@/lib/rate-limit-shared";
import { appendVisitorMessage, generateBotReply, getVisitorMessages } from "@/modules/live-chat/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const conversationId = url.searchParams.get("conversationId") ?? "";
  const visitorToken = url.searchParams.get("visitorToken") ?? "";
  const since = url.searchParams.get("since") ?? undefined;
  if (!conversationId || !visitorToken) {
    return NextResponse.json({ error: "Missing conversation." }, { status: 400 });
  }
  const messages = await getVisitorMessages({ conversationId, visitorToken, since });
  if (messages === null) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, messages });
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const limited = await rateLimitShared(`liveChatMsg:${ip}`, 30, 60_000);
  if (!limited.ok) {
    return NextResponse.json({ error: `Too many messages. Try again in ${limited.retryAfterSeconds}s.` }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const raw = body as Record<string, unknown>;
  const conversationId = typeof raw.conversationId === "string" ? raw.conversationId : "";
  const visitorToken = typeof raw.visitorToken === "string" ? raw.visitorToken : "";
  const message = typeof raw.message === "string" ? raw.message.trim().slice(0, 4000) : "";
  if (!conversationId || !visitorToken || !message) {
    return NextResponse.json({ error: "Conversation and message are required." }, { status: 400 });
  }

  const msg = await appendVisitorMessage({ conversationId, visitorToken, body: message });
  if (!msg) {
    return NextResponse.json({ error: "Could not send message." }, { status: 400 });
  }
  after(() => generateBotReply(conversationId));
  return NextResponse.json({ ok: true, message: msg });
}