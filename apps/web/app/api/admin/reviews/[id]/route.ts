import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/directory/prismaCatalog";
import { logAudit, type AuditAction } from "@/lib/audit";
import { TENANT_ID } from "@/lib/tenant";
import { getApiUser, canAccessSectionForUser } from "@/modules/auth";

async function authed(): Promise<boolean> {
  const user = await getApiUser();
  return user !== null && (await canAccessSectionForUser(user, "reviews"));
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await authed())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { id } = await params;

  const review = await prisma.review.findUnique({
    where: { id, tenantId: TENANT_ID },
    include: { listing: { select: { title: true, slug: true, tier: true } } },
  });

  if (!review) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(review);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await authed())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const { id } = await params;
    const data = await request.json();

    const review = await prisma.review.update({
      where: { id, tenantId: TENANT_ID },
      data: {
        status: data.status,
        response: data.response,
        respondedAt: data.response ? new Date() : null,
      },
    });

    const reviewAction: AuditAction =
      data.status === "APPROVED"
        ? "REVIEW_APPROVED"
        : data.status === "REJECTED"
          ? "REVIEW_REJECTED"
          : data.status === "FLAGGED"
            ? "REVIEW_FLAGGED"
            : "REVIEW_PENDING";
    await logAudit({
      action: reviewAction,
      entity: "Review",
      entityId: id,
      meta: { listingId: review.listingId },
    });

    return NextResponse.json(review);
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await authed())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const { id } = await params;

    await prisma.review.delete({ where: { id, tenantId: TENANT_ID } });

    await logAudit({
      action: "REVIEW_DELETE",
      entity: "Review",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete error:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}