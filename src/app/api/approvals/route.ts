import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, logActivity, hasPermission, qs } from "@/lib/api";
import type { ApprovalStatus, UsageType } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const status = qs(req, "status");
  const projectId = qs(req, "projectId");
  const q = qs(req, "q");

  // Reviewers see approvals assigned to them; others see all in their reach.
  const where = {
    ...(status ? { status: status as ApprovalStatus } : {}),
    ...(projectId ? { projectId } : {}),
    ...(q ? { title: { contains: q, mode: "insensitive" as const } } : {}),
    ...(user.role === "REVIEWER" ? { reviewerId: user.id } : {}),
  };

  const approvals = await db.approvalRequest.findMany({
    where,
    include: {
      project: { select: { id: true, name: true, code: true } },
      item: { select: { id: true, name: true } },
      performer: { select: { id: true, name: true, avatarUrl: true } },
      requester: { select: { id: true, name: true, avatar: true } },
      reviewer: { select: { id: true, name: true, avatar: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return ok(approvals);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "approvals:create")) return badRequest("Not permitted");

  const body = (await req.json()) as {
    projectId: string;
    itemId?: string;
    performerId?: string;
    reviewerId?: string;
    title: string;
    description?: string;
    usageType?: UsageType;
    territory?: string;
    usagePeriodStart?: string;
    usagePeriodEnd?: string;
    media?: string;
    conditions?: string;
    dueDate?: string;
  };

  if (!body.projectId || !body.title) return badRequest("projectId and title are required");

  const project = await db.project.findUnique({ where: { id: body.projectId }, select: { id: true, workspaceId: true } });
  if (!project) return badRequest("Project not found");

  const approval = await db.approvalRequest.create({
    data: {
      projectId: body.projectId,
      itemId: body.itemId ?? null,
      performerId: body.performerId ?? null,
      requesterId: user.id,
      reviewerId: body.reviewerId ?? null,
      title: body.title,
      description: body.description ?? null,
      status: "PENDING",
      usageType: body.usageType ?? "INTERNAL",
      territory: body.territory ?? null,
      usagePeriodStart: body.usagePeriodStart ? new Date(body.usagePeriodStart) : null,
      usagePeriodEnd: body.usagePeriodEnd ? new Date(body.usagePeriodEnd) : null,
      media: body.media ?? null,
      conditions: body.conditions ?? null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
    },
    include: {
      project: { select: { id: true, name: true, code: true } },
      performer: { select: { id: true, name: true, avatarUrl: true } },
    },
  });

  await logActivity({
    userId: user.id,
    workspaceId: project.workspaceId,
    action: "approval.create",
    entityType: "approval",
    entityId: approval.id,
    entityName: approval.title,
  });

  return created(approval);
}
