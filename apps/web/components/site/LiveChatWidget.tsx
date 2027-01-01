"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveChatSettings } from "@/modules/live-chat/settings-helpers";

type Grecaptcha = {
  ready: (callback: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

type ChatMessage = { id: string; sender: "VISITOR" | "STAFF" | "BOT"; body: string; createdAt: string };

const STORAGE_KEY = "liveChatConversation";

export default function LiveChatWidget({
  settings,
  recaptchaSiteKey = "",
}: {
  settings: LiveChatSettings;
  recaptchaSiteKey?: string;
}) {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [visitorToken, setVisitorToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSinceRef = useRef<string | null>(null);

  const positionClass = settings.position === "bottom-left" ? "left-4" : "right-4";

  // Restore conversation from localStorage.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { conversationId: string; visitorToken: string };
        setConversationId(parsed.conversationId);
        setVisitorToken(parsed.visitorToken);
      }
    } catch {
      // ignore
    }
  }, []);

  async function getRecaptchaToken(): Promise<string> {
    if (!recaptchaSiteKey || typeof window === "undefined") return "";
    const grecaptcha = (window as Window & { grecaptcha?: Grecaptcha }).grecaptcha;
    if (!grecaptcha) return "";
    return new Promise((resolve) => {
      grecaptcha.ready(() => {
        grecaptcha
          .execute(recaptchaSiteKey, { action: "live_chat" })
          .then(resolve)
          .catch(() => resolve(""));
      });
    });
  }

  const fetchMessages = useCallback(async () => {
    if (!conversationId || !visitorToken) return;
    const since = lastSinceRef.current ?? undefined;
    const params = new URLSearchParams({ conversationId, visitorToken });
    if (since) params.set("since", since);
    try {
      const res = await fetch(`/api/live-chat/messages?${params.toString()}`);
      const payload = (await res.json()) as { messages?: ChatMessage[] };
      if (res.ok && payload.messages && payload.messages.length > 0) {
        setMessages((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const next = [...prev];
          for (const m of payload.messages!) {
            if (!ids.has(m.id)) next.push(m);
          }
          return next;
        });
        lastSinceRef.current = payload.messages[payload.messages.length - 1].createdAt;
      }
    } catch {
      // ignore polling errors
    }
  }, [conversationId, visitorToken]);

  // Poll when open and conversation exists.
  useEffect(() => {
    if (!open || !conversationId) return;
    fetchMessages();
    pollRef.current = setInterval(fetchMessages, 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [open, conversationId, fetchMessages]);

  // Initial full load when conversation restored.
  useEffect(() => {
    if (conversationId && visitorToken && messages.length === 0) {
      lastSinceRef.current = null;
      fetchMessages();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, visitorToken]);

  async function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setError("");
    if (!consent) {
      setStatus("error");
      setError("Please accept the consent to continue.");
      return;
    }
    try {
      const recaptchaToken = await getRecaptchaToken();
      const response = await fetch("/api/live-chat/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, phone, message, website, recaptchaToken }),
      });
      const payload = (await response.json()) as { error?: string; conversationId?: string; visitorToken?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not start chat.");
      if (payload.conversationId && payload.visitorToken) {
        setConversationId(payload.conversationId);
        setVisitorToken(payload.visitorToken);
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ conversationId: payload.conversationId, visitorToken: payload.visitorToken }),
        );
        setMessages([]);
        lastSinceRef.current = null;
        setMessage("");
      }
      setStatus("idle");
    } catch (cause) {
      setStatus("error");
      setError(cause instanceof Error ? cause.message : "Could not start chat.");
    }
  }

  async function sendDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !conversationId || !visitorToken) return;
    const body = draft.trim();
    setDraft("");
    try {
      const res = await fetch("/api/live-chat/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId, visitorToken, message: body }),
      });
      const payload = (await res.json()) as { error?: string; message?: ChatMessage };
      if (!res.ok) throw new Error(payload.error ?? "Could not send message.");
      if (payload.message) {
        setMessages((prev) => [...prev, payload.message!]);
        lastSinceRef.current = payload.message.createdAt;
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send message.");
    }
  }

  // Accessibility: close on Escape.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className={`fixed bottom-4 ${positionClass} z-50 flex flex-col items-end gap-3`}>
      {open ? (
        <section
          role="dialog"
          aria-label={settings.title}
          aria-modal="false"
          className="w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl flex flex-col"
          style={{ maxHeight: "70vh" }}
        >
          <header className="flex items-center justify-between gap-3 px-4 py-3 text-white" style={{ backgroundColor: settings.accentColor }}>
            <div className="flex items-center gap-2">
              {settings.logoUrl && <img src={settings.logoUrl} alt="Company logo" className="h-6 w-auto" />}
              <p className="font-semibold">{settings.title}</p>
            </div>
            <p className="text-xs text-white/80">{settings.hoursText}</p>
            {settings.companyDescription && <p className="text-xs text-white/70 mt-1">{settings.companyDescription}</p>}
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-1 hover:bg-white/20">
              ✕
            </button>
          </header>
          <div className="p-4 border-b border-zinc-100">
            <p className="text-sm text-zinc-700">{settings.greeting}</p>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2" aria-live="polite">
            {conversationId ? (
              <>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                      m.sender === "VISITOR" ? "ml-auto bg-blue-600 text-white" : "bg-zinc-100 text-zinc-900"
                    }`}
                  >
                    {m.sender === "BOT" ? (
                      <p className="mb-1 text-[10px] uppercase tracking-wide opacity-60">Bot</p>
                    ) : null}
                    <p className="whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
                {messages.length === 0 ? <p className="text-xs text-zinc-400">No messages yet.</p> : null}
              </>
            ) : (
              <form onSubmit={start} className="grid gap-3">
                <input
                  name="name"
                  required
                  maxLength={200}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    name="email"
                    type="email"
                    required
                    maxLength={200}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  <input
                    name="phone"
                    type="tel"
                    maxLength={50}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone number"
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  name="message"
                  required
                  rows={3}
                  maxLength={4000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
                <label className="flex items-start gap-2 text-xs text-zinc-600">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                  <span>{settings.consentText}</span>
                </label>
                <input
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="absolute -left-[9999px]"
                  aria-hidden="true"
                />
                {status === "error" ? <p className="text-xs text-red-700">{error}</p> : null}
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                  style={{ backgroundColor: settings.accentColor }}
                >
                  {status === "sending" ? "Sending…" : "Start chat"}
                </button>
              </form>
            )}
          </div>
          {conversationId ? (
            <form onSubmit={sendDraft} className="flex gap-2 p-3 border-t border-zinc-200">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message…"
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg px-4 py-2 text-sm font-medium text-white"
                style={{ backgroundColor: settings.accentColor }}
              >
                Send
              </button>
            </form>
          ) : null}
          {error && conversationId ? <p className="px-3 pb-2 text-xs text-red-700">{error}</p> : null}
        </section>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close chat" : settings.title}
        className="rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
        style={{ backgroundColor: settings.accentColor }}
      >
        {open ? "Close" : settings.title}
      </button>
    </div>
  );
}