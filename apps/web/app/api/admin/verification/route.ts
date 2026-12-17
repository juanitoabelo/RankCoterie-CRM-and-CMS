import { Prisma, VerificationStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/directory/prismaCatalog";
import { logAudit, type AuditAction } from "@/lib/audit";
import { TENANT_ID } from "@/lib/tenant";
import { getApiUser, canAccessSectionForUser } from "@/modules/auth";
import { attachVerificationUsers } from "@/lib/verification-users";

async function authed(): Promise<boolean> {
  const user = await getApiUser();
  return user !== null && (await canAccessSectionForUser(user, "verification"));
}

export async function GET(request: NextRequest) {
  if (!(await authed())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const where: Prisma.VerificationRequestWhereInput = { tenantId: TENANT_ID };
  if (status && status !== "ALL") where.status = status as VerificationStatus;

  const requests = await prisma.verificationRequest.findMany({
    where,
    include: {
      listing: { select: { title: true, slug: true, companyName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(await attachVerificationUsers(requests));
}

export async function PATCH(request: NextRequest) {
  if (!(await authed())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const data = await request.json();
    const id = typeof data.id === "string" ? data.id : request.nextUrl.searchParams.get("id") ?? "";
    if (!id) {
      return NextResponse.json({ error: "Verification request id is required." }, { status: 400 });
    }

    const verificationRequest = await prisma.verificationRequest.findUnique({
      where: { id, tenantId: TENANT_ID },
      include: { listing: true },
    });

    if (!verificationRequest) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const updateData: Prisma.VerificationRequestUncheckedUpdateInput = {
      status: data.status as VerificationStatus,
      reviewedById: "admin-user-id", // TODO: get from session
      reviewedAt: new Date(),
    };

    if (data.status === "REJECTED" && data.rejectionReason) {
      updateData.rejectionReason = data.rejectionReason;
    }

    if (data.status === "APPROVED") {
      // Update listing badges
      const listing = await prisma.listing.findUnique({
        where: { id: verificationRequest.listingId },
        select: { badges: true },
      });

      const badges = (listing?.badges as string[]) || [];
      if (!badges.includes("verified")) {
        await prisma.listing.update({
          where: { id: verificationRequest.listingId },
          data: {
            badges: [...badges, "verified"],
            verifiedAt: new Date(),
            verifiedFields: { push: "verification" },
          },
        });
      }
    }

    const updated = await prisma.verificationRequest.update({
      where: { id, tenantId: TENANT_ID },
      data: updateData,
    });

    await logAudit({
      action: `VERIFICATION_${data.status}` as AuditAction,
      entity: "VerificationRequest",
      entityId: id,
      meta: { type: "VERIFICATION", listingId: verificationRequest.listingId },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}