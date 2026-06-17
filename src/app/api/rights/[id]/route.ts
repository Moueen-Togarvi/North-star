import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound, hasPermission } from "@/lib/api";
import type { ApprovalStatus } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "rights:manage")) return badRequest("Not permitted");
  const { id } = await params;
  const body = (await req.json()) as Partial<{
    usageType: string;
    territory: string;
    usagePeriodStart: string;
    usagePeriodEnd: string;
    media: string;
    status: ApprovalStatus;
    notes: string;
  }>;

  const existing = await db.rightsRecord.findUnique({ where: { id } });
  if (!existing) return notFound("Rights record not found");

  const record = await db.rightsRecord.update({
    where: { id },
    data: {
      ...(body.usageType !== undefined ? { usageType: body.usageType as never } : {}),
      ...(body.territory !== undefined ? { territory: body.territory } : {}),
      ...(body.usagePeriodStart !== undefined ? { usagePeriodStart: body.usagePeriodStart ? new Date(body.usagePeriodStart) : null } : {}),
      ...(body.usagePeriodEnd !== undefined ? { usagePeriodEnd: body.usagePeriodEnd ? new Date(body.usagePeriodEnd) : null } : {}),
      ...(body.media !== undefined ? { media: body.media } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    },
    include: { performer: { select: { id: true, name: true, avatarUrl: true } } },
  });
  return ok(record);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "rights:manage")) return badRequest("Not permitted");
  const { id } = await params;
  const existing = await db.rightsRecord.findUnique({ where: { id } });
  if (!existing) return notFound("Rights record not found");
  await db.rightsRecord.delete({ where: { id } });
  return ok({ ok: true });
}
