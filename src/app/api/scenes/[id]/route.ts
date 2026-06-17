import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound, logActivity, hasPermission } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");
  const { id } = await params;
  const body = (await req.json()) as Partial<{ name: string; code: string; description: string; sortOrder: number }>;

  const existing = await db.scene.findUnique({ where: { id }, select: { id: true, name: true, project: { select: { workspaceId: true } } } });
  if (!existing) return notFound("Scene not found");

  const scene = await db.scene.update({ where: { id }, data: {
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.code !== undefined ? { code: body.code } : {}),
    ...(body.description !== undefined ? { description: body.description } : {}),
    ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
  } });
  return ok(scene);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");
  const { id } = await params;
  const existing = await db.scene.findUnique({ where: { id }, select: { id: true, name: true, project: { select: { workspaceId: true } } } });
  if (!existing) return notFound("Scene not found");
  await db.scene.delete({ where: { id } });
  await logActivity({ userId: user.id, workspaceId: existing.project?.workspaceId, action: "scene.delete", entityType: "scene", entityId: id, entityName: existing.name });
  return ok({ ok: true });
}
