export interface LiveChatSettings {
  enabled: boolean;
  title: string;
  greeting: string;
  hoursText: string;
  consentText: string;
  position: "bottom-right" | "bottom-left";
  accentColor: string;
  leadSource: string;
  logoUrl: string;
  companyDescription: string;
  botEnabled: boolean;
  botPrompt: string;
  botFallbackText: string;
  botMaxReplies: number;
  botHandoffKeywords: string;
}

export const DEFAULT_LIVE_CHAT_SETTINGS: LiveChatSettings = {
  enabled: false,
  title: "Chat with us",
  greeting: "How can we help?",
  hoursText: "We usually reply during business hours.",
  consentText: "By sending a message you agree we may contact you about your inquiry.",
  position: "bottom-right",
  accentColor: "#2563eb",
  leadSource: "live-chat",
  logoUrl: "",
  companyDescription: "",
  botEnabled: false,
  botPrompt:
    "You are the live chat assistant for this website. Help visitors with general questions about the site and its services.",
  botFallbackText: "A team member will reply to you soon.",
  botMaxReplies: 5,
  botHandoffKeywords: "human, agent, representative, refund, cancel, complaint",
};

export const BOT_PROMPT_MAX = 2000;
export const BOT_FALLBACK_MAX = 400;
export const BOT_KEYWORDS_MAX = 200;
export const BOT_MAX_REPLIES_LIMIT = 20;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function intInRange(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(parsed)));
}

export function normalizeLiveChatSettings(value: unknown): LiveChatSettings {
  if (!value || typeof value !== "object") return { ...DEFAULT_LIVE_CHAT_SETTINGS };
  const raw = value as Record<string, unknown>;
  const color = text(raw.accentColor, 7);
  const position = raw.position === "bottom-left" ? "bottom-left" : "bottom-right";

  return {
    enabled: raw.enabled === true,
    title: text(raw.title, 80) || DEFAULT_LIVE_CHAT_SETTINGS.title,
    greeting: text(raw.greeting, 400) || DEFAULT_LIVE_CHAT_SETTINGS.greeting,
    hoursText: text(raw.hoursText, 200) || DEFAULT_LIVE_CHAT_SETTINGS.hoursText,
    consentText: text(raw.consentText, 400) || DEFAULT_LIVE_CHAT_SETTINGS.consentText,
    position,
    accentColor: HEX_COLOR.test(color) ? color : DEFAULT_LIVE_CHAT_SETTINGS.accentColor,
    leadSource: text(raw.leadSource, 80) || DEFAULT_LIVE_CHAT_SETTINGS.leadSource,
    logoUrl: text(raw.logoUrl, 200) || DEFAULT_LIVE_CHAT_SETTINGS.logoUrl,
    companyDescription: text(raw.companyDescription, 500) || DEFAULT_LIVE_CHAT_SETTINGS.companyDescription,
    botEnabled: raw.botEnabled === true,
    botPrompt: text(raw.botPrompt, BOT_PROMPT_MAX) || DEFAULT_LIVE_CHAT_SETTINGS.botPrompt,
    botFallbackText:
      text(raw.botFallbackText, BOT_FALLBACK_MAX) || DEFAULT_LIVE_CHAT_SETTINGS.botFallbackText,
    botMaxReplies: intInRange(
      raw.botMaxReplies,
      DEFAULT_LIVE_CHAT_SETTINGS.botMaxReplies,
      0,
      BOT_MAX_REPLIES_LIMIT,
    ),
    botHandoffKeywords:
      typeof raw.botHandoffKeywords === "string"
        ? text(raw.botHandoffKeywords, BOT_KEYWORDS_MAX)
        : DEFAULT_LIVE_CHAT_SETTINGS.botHandoffKeywords,
  };
}

export function validateLiveChatSettings(settings: LiveChatSettings): string[] {
  const errors: string[] = [];
  if (settings.title.length > 80) errors.push("Title must be 80 characters or fewer.");
  if (settings.greeting.length > 400) errors.push("Greeting must be 400 characters or fewer.");
  if (settings.hoursText.length > 200) errors.push("Hours text must be 200 characters or fewer.");
  if (settings.consentText.length > 400) errors.push("Consent text must be 400 characters or fewer.");
  if (settings.logoUrl.length > 200) errors.push("Logo URL must be 200 characters or fewer.");
  if (settings.companyDescription.length > 500) errors.push("Company description must be 500 characters or fewer.");
  if (!HEX_COLOR.test(settings.accentColor)) errors.push("Accent color must be a 6-digit hex color.");
  if (settings.position !== "bottom-right" && settings.position !== "bottom-left") {
    errors.push("Position must be bottom-right or bottom-left.");
  }
  if (settings.botPrompt.length > BOT_PROMPT_MAX) {
    errors.push(`Bot instructions must be ${BOT_PROMPT_MAX} characters or fewer.`);
  }
  if (settings.botFallbackText.length > BOT_FALLBACK_MAX) {
    errors.push(`Bot fallback text must be ${BOT_FALLBACK_MAX} characters or fewer.`);
  }
  if (settings.botHandoffKeywords.length > BOT_KEYWORDS_MAX) {
    errors.push(`Bot handoff keywords must be ${BOT_KEYWORDS_MAX} characters or fewer.`);
  }
  if (
    !Number.isInteger(settings.botMaxReplies) ||
    settings.botMaxReplies < 0 ||
    settings.botMaxReplies > BOT_MAX_REPLIES_LIMIT
  ) {
    errors.push(`Bot reply limit must be a whole number from 0 to ${BOT_MAX_REPLIES_LIMIT}.`);
  }
  return errors;
}
