import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, logActivity, hasPermission, qs } from "@/lib/api";
import type { ItemStatus, ItemType } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const projectId = qs(req, "projectId");
  const status = qs(req, "status");
  const q = qs(req, "q");

  const items = await db.item.findMany({
    where: {
      ...(projectId ? { projectId } : {}),
      ...(status ? { status: status as ItemStatus } : {}),
      ...(q ? { name: { contains: q, mode: "insensitive" as const } } : {}),
    },
    include: {
      assignee: { select: { id: true, name: true, avatar: true } },
      scene: { select: { id: true, name: true, code: true } },
      shot: { select: { id: true, name: true, code: true } },
      _count: { select: { assets: true, approvals: true, performers: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return ok(items);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");

  const body = (await req.json()) as {
    projectId: string;
    sceneId?: string;
    shotId?: string;
    name: string;
    type?: ItemType;
    status?: ItemStatus;
    description?: string;
    assigneeId?: string;
    priority?: string;
    dueDate?: string;
  };

  if (!body.projectId || !body.name) return badRequest("projectId and name are required");

  const project = await db.project.findUnique({ where: { id: body.projectId } });
  if (!project) return badRequest("Project not found");

  const count = await db.item.count({ where: { projectId: body.projectId } });
  const item = await db.item.create({
    data: {
      projectId: body.projectId,
      sceneId: body.sceneId ?? null,
      shotId: body.shotId ?? null,
      name: body.name,
      type: body.type ?? "SHOT",
      status: body.status ?? "BACKLOG",
      description: body.description ?? null,
      assigneeId: body.assigneeId ?? null,
      priority: body.priority ?? "MEDIUM",
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      sortOrder: count,
    },
    include: {
      assignee: { select: { id: true, name: true, avatar: true } },
      scene: { select: { id: true, name: true, code: true } },
      shot: { select: { id: true, name: true, code: true } },
    },
  });

  await logActivity({
    userId: user.id,
    workspaceId: project.workspaceId,
    action: "item.create",
    entityType: "item",
    entityId: item.id,
    entityName: item.name,
  });

  return created(item);
}
