import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, logActivity, hasPermission } from "@/lib/api";
import type { ItemStatus } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/items/bulk
// body: { ids: string[], action: "status" | "delete" | "assign", status?: ItemStatus, assigneeId?: string | null }
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");

  const body = (await req.json()) as {
    ids: string[];
    action: "status" | "delete" | "assign" | "priority";
    status?: ItemStatus;
    assigneeId?: string | null;
    priority?: string;
  };

  if (!body.ids?.length) return badRequest("ids is required");
  if (!["status", "delete", "assign", "priority"].includes(body.action)) return badRequest("Invalid action");
  if (body.action === "status" && !body.status) return badRequest("status is required for status action");
  if (body.action === "assign" && body.assigneeId === undefined) return badRequest("assigneeId is required for assign action");
  if (body.action === "priority" && !body.priority) return badRequest("priority is required for priority action");

  if (body.action === "delete") {
    // Fetch names for activity log before deleting
    const items = await db.item.findMany({
      where: { id: { in: body.ids } },
      select: { id: true, name: true, project: { select: { workspaceId: true } } },
    });
    const workspaceId = items[0]?.project?.workspaceId ?? null;
    await db.item.deleteMany({ where: { id: { in: body.ids } } });
    for (const it of items) {
      await logActivity({
        userId: user.id,
        workspaceId,
        action: "item.delete",
        entityType: "item",
        entityId: it.id,
        entityName: it.name,
        metadata: { bulk: true },
      });
    }
    return ok({ deleted: body.ids.length });
  }

  // status, assign, or priority action — fetch items for activity logging
  const items = await db.item.findMany({
    where: { id: { in: body.ids } },
    select: { id: true, name: true, status: true, assigneeId: true, priority: true, project: { select: { workspaceId: true } } },
  });
  const workspaceId = items[0]?.project?.workspaceId ?? null;

  if (body.action === "status") {
    await db.item.updateMany({
      where: { id: { in: body.ids } },
      data: { status: body.status! },
    });

    for (const it of items) {
      if (it.status !== body.status) {
        await logActivity({
          userId: user.id,
          workspaceId,
          action: "item.update",
          entityType: "item",
          entityId: it.id,
          entityName: it.name,
          metadata: { bulk: true, statusFrom: it.status, statusTo: body.status },
        });
      }
    }
    return ok({ updated: body.ids.length });
  }

  // assign action
  if (body.action === "assign") {
    const assigneeId = body.assigneeId ?? null;
    await db.item.updateMany({
      where: { id: { in: body.ids } },
      data: { assigneeId },
    });

    for (const it of items) {
      if (it.assigneeId !== assigneeId) {
        await logActivity({
          userId: user.id,
          workspaceId,
          action: "item.update",
          entityType: "item",
          entityId: it.id,
          entityName: it.name,
          metadata: { bulk: true, assigneeFrom: it.assigneeId, assigneeTo: assigneeId },
        });
      }
    }
    return ok({ updated: body.ids.length });
  }

  // priority action
  const priority = body.priority!;
  await db.item.updateMany({
    where: { id: { in: body.ids } },
    data: { priority },
  });

  for (const it of items) {
    if (it.priority !== priority) {
      await logActivity({
        userId: user.id,
        workspaceId,
        action: "item.update",
        entityType: "item",
        entityId: it.id,
        entityName: it.name,
        metadata: { bulk: true, priorityFrom: it.priority, priorityTo: priority },
      });
    }
  }

  return ok({ updated: body.ids.length });
}
