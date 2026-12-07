import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/modules/shared";
import { TENANT_ID } from "@/modules/shared";
import crypto from "crypto";
import { consumeLeadCredit, enqueueLeadCreatedDeliveries } from "@/lib/billing/lead-credit";

/** Constant-time check of the signature against any configured endpoint secret. */
function signatureMatches(
  signature: string | null,
  body: string,
  secrets: string[],
): boolean {
  if (!signature) return false;
  const provided = Buffer.from(signature, "utf8");
  return secrets.some((secret) => {
    const expected = Buffer.from(
      crypto.createHmac("sha256", secret).update(body).digest("hex"),
      "utf8",
    );
    return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
  });
}

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get("x-webhook-signature");
    const body = await request.text();

    // Authenticate first: every delivery must be signed with a configured
    // endpoint secret. Unsigned or unconfigured traffic is rejected (it was
    // previously accepted, which let anyone inject leads and consume credits).
    const endpoints = await prisma.webhookEndpoint.findMany({
      where: { tenantId: TENANT_ID, isActive: true, events: { has: "lead.created" } },
      select: { secretKey: true },
    });
    const secrets = endpoints
      .map((endpoint) => endpoint.secretKey)
      .filter((secret): secret is string => typeof secret === "string" && secret.length > 0);
    if (secrets.length === 0 || !signatureMatches(signature, body, secrets)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const data = JSON.parse(body);

    // Count the lead against the listing's monthly credits (shared ledger logic).
    const listingId = data.listingId;
    if (typeof listingId === "string" && listingId) {
      await consumeLeadCredit(listingId);
    }

    // Queue delivery records for all subscribed endpoints.
    await enqueueLeadCreatedDeliveries(data);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Lead webhook error:", error);
    return NextResponse.json({ error: "Failed to process lead webhook" }, { status: 500 });
  }
}
