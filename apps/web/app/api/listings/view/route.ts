import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/modules/shared";

export const dynamic = "force-dynamic";

/**
 * Records a listing page view. Called by ListingViewTracker on the client so
 * the listing page itself stays static. Crawlers and prefetches never run the
 * tracker; the user-agent check is an extra guard.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ ok: false }, { status: 400 });

    const userAgent = req.headers.get("user-agent") ?? "";
    if (/bot|crawler|spider|crawling|preview/i.test(userAgent)) {
      return NextResponse.json({ ok: true });
    }

    await prisma.listing.update({
      where: { id },
      data: { viewCount: { increment: 1 }, lastViewedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  } catch {
    // Never surface a view-count failure to the visitor.
    return NextResponse.json({ ok: false });
  }
}
