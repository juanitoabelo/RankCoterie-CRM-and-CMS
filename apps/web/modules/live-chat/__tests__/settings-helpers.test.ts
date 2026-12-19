import { describe, expect, it } from "vitest";
import { DEFAULT_LIVE_CHAT_SETTINGS, normalizeLiveChatSettings, validateLiveChatSettings } from "../settings-helpers";

describe("normalizeLiveChatSettings", () => {
  it("normalizes safe public widget settings", () => {
    const result = normalizeLiveChatSettings({
      enabled: true,
      title: "  Chat with us  ",
      greeting: "  How can we help?  ",
      position: "top-right",
      accentColor: "#06b6d4",
      leadSource: "  live-chat ",
    });

    expect(result).toEqual({
      enabled: true,
      title: "Chat with us",
      greeting: "How can we help?",
      hoursText: "We usually reply during business hours.",
      consentText: "By sending a message you agree we may contact you about your inquiry.",
      position: "bottom-right",
      accentColor: "#06b6d4",
      leadSource: "live-chat",
      botEnabled: false,
      botPrompt: DEFAULT_LIVE_CHAT_SETTINGS.botPrompt,
      botFallbackText: DEFAULT_LIVE_CHAT_SETTINGS.botFallbackText,
      botMaxReplies: 5,
      botHandoffKeywords: DEFAULT_LIVE_CHAT_SETTINGS.botHandoffKeywords,
    });
  });

  it("falls back when the accent color is unsafe", () => {
    const result = normalizeLiveChatSettings({ accentColor: "url(javascript:alert(1))" });
    expect(result.accentColor).toBe(DEFAULT_LIVE_CHAT_SETTINGS.accentColor);
  });

  it("clamps the bot reply limit and keeps an explicit empty keyword list", () => {
    const result = normalizeLiveChatSettings({
      botEnabled: true,
      botMaxReplies: 999,
      botHandoffKeywords: "",
    });
    expect(result.botEnabled).toBe(true);
    expect(result.botMaxReplies).toBe(20);
    expect(result.botHandoffKeywords).toBe("");
  });
});

describe("validateLiveChatSettings", () => {
  it("returns no errors for valid settings", () => {
    expect(validateLiveChatSettings(DEFAULT_LIVE_CHAT_SETTINGS)).toEqual([]);
  });

  it("rejects overlong text and invalid colors", () => {
    const errors = validateLiveChatSettings({
      ...DEFAULT_LIVE_CHAT_SETTINGS,
      title: "x".repeat(81),
      greeting: "y".repeat(401),
      accentColor: "red; background-image:url(x)",
    });

    expect(errors).toContain("Title must be 80 characters or fewer.");
    expect(errors).toContain("Greeting must be 400 characters or fewer.");
    expect(errors).toContain("Accent color must be a 6-digit hex color.");
  });

  it("rejects invalid bot settings", () => {
    const errors = validateLiveChatSettings({
      ...DEFAULT_LIVE_CHAT_SETTINGS,
      botPrompt: "x".repeat(2001),
      botFallbackText: "y".repeat(401),
      botMaxReplies: 21,
    });

    expect(errors).toContain("Bot instructions must be 2000 characters or fewer.");
    expect(errors).toContain("Bot fallback text must be 400 characters or fewer.");
    expect(errors).toContain("Bot reply limit must be a whole number from 0 to 20.");
  });
});
