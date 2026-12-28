import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound, logActivity, hasPermission } from "@/lib/api";
import type { ItemStatus } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const item = await db.item.findUnique({
    where: { id },
    include: {
      assignee: { select: { id: true, name: true, avatar: true } },
      scene: { select: { id: true, name: true, code: true } },
      shot: { select: { id: true, name: true, code: true } },
      project: { select: { id: true, name: true, code: true, workspaceId: true } },
      assets: { select: { id: true, name: true, type: true, url: true, thumbnailUrl: true, mimeType: true, size: true } },
      approvals: { include: { performer: { select: { id: true, name: true, avatarUrl: true } }, requester: { select: { id: true, name: true } } } },
      performers: { include: { performer: { select: { id: true, name: true, type: true, avatarUrl: true } } } },
      _count: { select: { assets: true, approvals: true } },
    },
  });
  if (!item) return notFound("Item not found");
  return ok(item);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");
  const { id } = await params;

  const body = (await req.json()) as Partial<{
    name: string;
    type: string;
    status: ItemStatus;
    description: string;
    assigneeId: string | null;
    priority: string;
    dueDate: string | null;
    sceneId: string | null;
    shotId: string | null;
    sortOrder: number;
  }>;

  const existing = await db.item.findUnique({ where: { id }, select: { id: true, name: true, status: true, projectId: true, project: { select: { workspaceId: true } } } });
  if (!existing) return notFound("Item not found");

  const item = await db.item.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.type !== undefined ? { type: body.type as never } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId } : {}),
      ...(body.priority !== undefined ? { priority: body.priority } : {}),
      ...(body.dueDate !== undefined ? { dueDate: body.dueDate ? new Date(body.dueDate) : null } : {}),
      ...(body.sceneId !== undefined ? { sceneId: body.sceneId } : {}),
      ...(body.shotId !== undefined ? { shotId: body.shotId } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
    },
    include: {
      assignee: { select: { id: true, name: true, avatar: true } },
      scene: { select: { id: true, name: true, code: true } },
      shot: { select: { id: true, name: true, code: true } },
    },
  });

  if (body.status && body.status !== existing.status) {
    await logActivity({
      userId: user.id,
      workspaceId: existing.project?.workspaceId,
      action: "item.update",
      entityType: "item",
      entityId: item.id,
      entityName: item.name,
      metadata: { statusFrom: existing.status, statusTo: body.status },
    });
  }

  return ok(item);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");
  const { id } = await params;

  const existing = await db.item.findUnique({ where: { id }, select: { id: true, name: true, project: { select: { workspaceId: true } } } });
  if (!existing) return notFound("Item not found");

  await db.item.delete({ where: { id } });
  await logActivity({
    userId: user.id,
    workspaceId: existing.project?.workspaceId,
    action: "item.delete",
    entityType: "item",
    entityId: id,
    entityName: existing.name,
  });

  return ok({ ok: true });
}
