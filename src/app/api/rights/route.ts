import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, hasPermission, qs } from "@/lib/api";
import type { ApprovalStatus, UsageType } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const performerId = qs(req, "performerId");
  const status = qs(req, "status");

  const rights = await db.rightsRecord.findMany({
    where: {
      ...(performerId ? { performerId } : {}),
      ...(status ? { status: status as ApprovalStatus } : {}),
    },
    include: {
      performer: { select: { id: true, name: true, avatarUrl: true, type: true } },
      approvalRequest: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return ok(rights);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "rights:manage")) return badRequest("Not permitted");

  const body = (await req.json()) as {
    performerId: string;
    approvalRequestId?: string;
    usageType?: UsageType;
    territory?: string;
    usagePeriodStart?: string;
    usagePeriodEnd?: string;
    media?: string;
    status?: ApprovalStatus;
    notes?: string;
  };

  if (!body.performerId) return badRequest("performerId is required");

  const record = await db.rightsRecord.create({
    data: {
      performerId: body.performerId,
      approvalRequestId: body.approvalRequestId ?? null,
      usageType: body.usageType ?? "INTERNAL",
      territory: body.territory ?? null,
      usagePeriodStart: body.usagePeriodStart ? new Date(body.usagePeriodStart) : null,
      usagePeriodEnd: body.usagePeriodEnd ? new Date(body.usagePeriodEnd) : null,
      media: body.media ?? null,
      status: body.status ?? "PENDING",
      notes: body.notes ?? null,
    },
    include: { performer: { select: { id: true, name: true, avatarUrl: true, type: true } } },
  });
  return created(record);
}
