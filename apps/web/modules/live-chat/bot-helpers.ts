export const BOT_SAFETY_INSTRUCTIONS = [
  "Reply in plain text in the visitor's language.",
  "Keep replies short: 2 to 4 sentences.",
  "Do not invent prices, policies, links, or facts.",
  "If you are unsure, or if the visitor asks for a person, say a team member will reply soon.",
].join(" ");

export function parseHandoffKeywords(raw: string): string[] {
  return raw
    .split(",")
    .map((keyword) => keyword.trim().toLowerCase())
    .filter(Boolean);
}

export function matchesHandoffKeywords(body: string, keywordsRaw: string): boolean {
  const text = body.toLowerCase();
  return parseHandoffKeywords(keywordsRaw).some((keyword) => text.includes(keyword));
}

export function formatBotTranscript(
  messages: Array<{ sender: string; body: string }>,
): string {
  return messages
    .map((message) => {
      const who =
        message.sender === "VISITOR" ? "Visitor" : message.sender === "BOT" ? "Assistant" : "Staff";
      return `${who}: ${message.body}`;
    })
    .join("\n");
}

export function buildBotSystemPrompt(botPrompt: string): string {
  return `${botPrompt}\n\n${BOT_SAFETY_INSTRUCTIONS}`;
}
