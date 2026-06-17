import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, logActivity, hasPermission, qs } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const projectId = qs(req, "projectId");

  const scenes = await db.scene.findMany({
    where: projectId ? { projectId } : {},
    include: {
      shots: { orderBy: { sortOrder: "asc" } },
      _count: { select: { items: true } },
    },
    orderBy: { sortOrder: "asc" },
  });
  return ok(scenes);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");

  const body = (await req.json()) as { projectId: string; name: string; code: string; description?: string };
  if (!body.projectId || !body.name || !body.code) return badRequest("projectId, name and code are required");

  const project = await db.project.findUnique({ where: { id: body.projectId }, select: { id: true, workspaceId: true } });
  if (!project) return badRequest("Project not found");

  const count = await db.scene.count({ where: { projectId: body.projectId } });
  const scene = await db.scene.create({
    data: {
      projectId: body.projectId,
      name: body.name,
      code: body.code,
      description: body.description ?? null,
      sortOrder: count,
    },
    include: { shots: true },
  });

  await logActivity({
    userId: user.id,
    workspaceId: project.workspaceId,
    action: "scene.create",
    entityType: "scene",
    entityId: scene.id,
    entityName: scene.name,
  });

  return created(scene);
}
