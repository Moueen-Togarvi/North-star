import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, logActivity, hasPermission } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/assets/bulk
// body: { ids: string[], action: "delete" | "tag", tags?: string }
//   - action "delete": deletes the assets
//   - action "tag": replaces the tags field on all selected assets
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "assets:upload")) return badRequest("Not permitted");

  const body = (await req.json()) as {
    ids: string[];
    action: "delete" | "tag";
    tags?: string;
  };

  if (!body.ids?.length) return badRequest("ids is required");
  if (!["delete", "tag"].includes(body.action)) return badRequest("Invalid action");
  if (body.action === "tag" && body.tags === undefined) return badRequest("tags is required for tag action");

  const assets = await db.asset.findMany({
    where: { id: { in: body.ids } },
    select: { id: true, name: true, storagePath: true, project: { select: { workspaceId: true } } },
  });
  const workspaceId = assets[0]?.project?.workspaceId ?? null;

  if (body.action === "delete") {
    if (!hasPermission(user.role, "assets:delete")) return badRequest("Not permitted to delete");
    await db.asset.deleteMany({ where: { id: { in: body.ids } } });
    await db.assetFile.deleteMany({ where: { name: { in: assets.map((a) => a.storagePath) } } });
    for (const a of assets) {
      await logActivity({
        userId: user.id,
        workspaceId,
        action: "asset.delete",
        entityType: "asset",
        entityId: a.id,
        entityName: a.name,
        metadata: { bulk: true },
      });
    }
    return ok({ deleted: body.ids.length });
  }

  // tag action — replace tags on all selected assets
  await db.asset.updateMany({
    where: { id: { in: body.ids } },
    data: { tags: body.tags ?? null },
  });

  for (const a of assets) {
    await logActivity({
      userId: user.id,
      workspaceId,
      action: "asset.update",
      entityType: "asset",
      entityId: a.id,
      entityName: a.name,
      metadata: { bulk: true, tags: body.tags },
    });
  }

  return ok({ updated: body.ids.length });
}
