import { describe, expect, it } from "vitest";
import {
  BOT_SAFETY_INSTRUCTIONS,
  buildBotSystemPrompt,
  formatBotTranscript,
  matchesHandoffKeywords,
  parseHandoffKeywords,
} from "../bot-helpers";

describe("parseHandoffKeywords", () => {
  it("splits, trims, and lowercases keywords", () => {
    expect(parseHandoffKeywords("  Human , AGENT,, refund ")).toEqual(["human", "agent", "refund"]);
  });
});

describe("matchesHandoffKeywords", () => {
  it("matches keywords in a visitor message", () => {
    expect(matchesHandoffKeywords("I want to talk to a human", "human, agent")).toBe(true);
    expect(matchesHandoffKeywords("Please CANCEL my order", "human, cancel")).toBe(true);
  });

  it("does not match when keywords are empty or absent", () => {
    expect(matchesHandoffKeywords("Hello there", "")).toBe(false);
    expect(matchesHandoffKeywords("Hello there", "human, refund")).toBe(false);
  });
});

describe("formatBotTranscript", () => {
  it("labels each sender role", () => {
    const transcript = formatBotTranscript([
      { sender: "VISITOR", body: "Hi" },
      { sender: "BOT", body: "Hello!" },
      { sender: "STAFF", body: "Can I help?" },
    ]);
    expect(transcript).toBe("Visitor: Hi\nAssistant: Hello!\nStaff: Can I help?");
  });
});

describe("buildBotSystemPrompt", () => {
  it("combines the saved prompt with safety instructions", () => {
    const prompt = buildBotSystemPrompt("Be friendly.");
    expect(prompt).toContain("Be friendly.");
    expect(prompt).toContain(BOT_SAFETY_INSTRUCTIONS);
  });
});
