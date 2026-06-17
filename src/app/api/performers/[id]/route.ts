import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound, logActivity, hasPermission } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const performer = await db.performer.findUnique({
    where: { id },
    include: {
      rights: { orderBy: { createdAt: "desc" } },
      items: { include: { item: { select: { id: true, name: true, status: true, project: { select: { id: true, name: true, code: true } } } } } },
      approvals: { include: { project: { select: { id: true, name: true, code: true } } } },
      _count: { select: { rights: true, items: true, approvals: true } },
    },
  });
  if (!performer) return notFound("Performer not found");
  return ok(performer);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "performers:manage")) return badRequest("Not permitted");
  const { id } = await params;
  const body = (await req.json()) as Record<string, unknown>;

  const existing = await db.performer.findUnique({ where: { id }, select: { id: true, name: true, workspaceId: true } });
  if (!existing) return notFound("Performer not found");

  const allowed = ["name", "type", "email", "phone", "representative", "representativeEmail", "status", "bio", "avatarUrl", "location", "tags"];
  const data: Record<string, unknown> = {};
  for (const k of allowed) if (k in body) data[k] = body[k];

  const performer = await db.performer.update({ where: { id }, data, include: { _count: { select: { rights: true, items: true, approvals: true } } } });
  return ok(performer);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "performers:manage")) return badRequest("Not permitted");
  const { id } = await params;
  const existing = await db.performer.findUnique({ where: { id }, select: { id: true, name: true, workspaceId: true } });
  if (!existing) return notFound("Performer not found");
  await db.performer.delete({ where: { id } });
  await logActivity({ userId: user.id, workspaceId: existing.workspaceId, action: "performer.delete", entityType: "performer", entityId: id, entityName: existing.name });
  return ok({ ok: true });
}
