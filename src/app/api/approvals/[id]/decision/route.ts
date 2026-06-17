import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound, logActivity, hasPermission } from "@/lib/api";
import type { ApprovalStatus } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/approvals/[id]/decision
// body: { decision: "APPROVED" | "REJECTED" | "REVISION_REQUESTED", notes?: string }
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "approvals:decide")) return badRequest("Not permitted to decide approvals");
  const { id } = await params;

  const body = (await req.json()) as { decision: ApprovalStatus; notes?: string };
  if (!["APPROVED", "REJECTED", "REVISION_REQUESTED"].includes(body.decision)) {
    return badRequest("Invalid decision");
  }

  const existing = await db.approvalRequest.findUnique({
    where: { id },
    include: { project: { select: { id: true, name: true, workspaceId: true } }, performer: { select: { id: true, name: true } } },
  });
  if (!existing) return notFound("Approval not found");

  // Reviewers may only decide approvals assigned to them.
  if (user.role === "REVIEWER" && existing.reviewerId !== user.id) {
    return badRequest("This approval is not assigned to you");
  }

  const approval = await db.approvalRequest.update({
    where: { id },
    data: {
      status: body.decision,
      decidedAt: new Date(),
      reviewerId: existing.reviewerId ?? user.id,
      reviewerNotes: body.notes ?? existing.reviewerNotes,
    },
  });

  const actionLabel =
    body.decision === "APPROVED" ? "approval.approve" :
    body.decision === "REJECTED" ? "approval.reject" : "approval.revision";

  await logActivity({
    userId: user.id,
    workspaceId: existing.project?.workspaceId,
    action: actionLabel,
    entityType: "approval",
    entityId: approval.id,
    entityName: existing.title,
    metadata: { decision: body.decision, notes: body.notes },
  });

  // If approved, auto-create an approved rights record linked to the performer.
  if (body.decision === "APPROVED" && existing.performerId) {
    await db.rightsRecord.create({
      data: {
        approvalRequestId: approval.id,
        performerId: existing.performerId,
        usageType: existing.usageType,
        territory: existing.territory,
        usagePeriodStart: existing.usagePeriodStart,
        usagePeriodEnd: existing.usagePeriodEnd,
        media: existing.media,
        status: "APPROVED",
        notes: body.notes ?? null,
      },
    });
  }

  return ok(approval);
}
