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
  if (!hasPermission(user.role, "assets:upload")) return badRequest("Not permitted");
  const { id } = await params;
  const body = (await req.json()) as Partial<{ name: string; description: string; tags: string; itemId: string | null }>;

  const existing = await db.asset.findUnique({ where: { id }, select: { id: true, name: true, project: { select: { workspaceId: true } } } });
  if (!existing) return notFound("Asset not found");

  const asset = await db.asset.update({ where: { id }, data: {
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.description !== undefined ? { description: body.description } : {}),
    ...(body.tags !== undefined ? { tags: body.tags } : {}),
    ...(body.itemId !== undefined ? { itemId: body.itemId } : {}),
  } });
  return ok(asset);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "assets:delete")) return badRequest("Not permitted");
  const { id } = await params;
  const existing = await db.asset.findUnique({ where: { id }, select: { id: true, name: true, storagePath: true, project: { select: { workspaceId: true } } } });
  if (!existing) return notFound("Asset not found");
  await db.asset.delete({ where: { id } });
  await db.assetFile.deleteMany({ where: { name: existing.storagePath } });
  await logActivity({ userId: user.id, workspaceId: existing.project?.workspaceId, action: "asset.delete", entityType: "asset", entityId: id, entityName: existing.name });
  return ok({ ok: true });
}
