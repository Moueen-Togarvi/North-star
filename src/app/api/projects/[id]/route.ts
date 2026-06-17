import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound, logActivity, hasPermission } from "@/lib/api";
import type { ProjectStatus } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const project = await db.project.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, avatar: true, title: true } },
      scenes: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { items: true } }, shots: { orderBy: { sortOrder: "asc" } } } },
      _count: { select: { items: true, assets: true, approvals: true } },
    },
  });
  if (!project) return notFound("Project not found");

  return ok(project);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "projects:edit")) return badRequest("Not permitted");
  const { id } = await params;

  const body = (await req.json()) as Partial<{
    name: string;
    code: string;
    description: string;
    status: ProjectStatus;
    startDate: string;
    dueDate: string;
    tags: string;
    coverColor: string;
    ownerId: string;
  }>;

  const existing = await db.project.findUnique({ where: { id } });
  if (!existing) return notFound("Project not found");

  const project = await db.project.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.code !== undefined ? { code: body.code } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.startDate !== undefined ? { startDate: body.startDate ? new Date(body.startDate) : null } : {}),
      ...(body.dueDate !== undefined ? { dueDate: body.dueDate ? new Date(body.dueDate) : null } : {}),
      ...(body.tags !== undefined ? { tags: body.tags } : {}),
      ...(body.coverColor !== undefined ? { coverColor: body.coverColor } : {}),
      ...(body.ownerId !== undefined ? { ownerId: body.ownerId } : {}),
    },
    include: { owner: { select: { id: true, name: true, avatar: true } } },
  });

  await logActivity({
    userId: user.id,
    workspaceId: existing.workspaceId,
    action: "project.update",
    entityType: "project",
    entityId: project.id,
    entityName: project.name,
  });

  return ok(project);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "projects:delete")) return badRequest("Not permitted");
  const { id } = await params;

  const existing = await db.project.findUnique({ where: { id } });
  if (!existing) return notFound("Project not found");

  await db.project.delete({ where: { id } });
  await logActivity({
    userId: user.id,
    workspaceId: existing.workspaceId,
    action: "project.delete",
    entityType: "project",
    entityId: id,
    entityName: existing.name,
  });

  return ok({ ok: true });
}
