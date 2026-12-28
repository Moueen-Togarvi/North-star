import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, logActivity, hasPermission, qs } from "@/lib/api";
import type { ProjectStatus } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const status = qs(req, "status");
  const q = qs(req, "q");

  const projects = await db.project.findMany({
    where: {
      ...(status ? { status: status as ProjectStatus } : {}),
      ...(q
        ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { code: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] }
        : {}),
    },
    include: {
      owner: { select: { id: true, name: true, avatar: true } },
      _count: { select: { items: true, assets: true, approvals: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return ok(projects);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "projects:create")) return badRequest("Not permitted to create projects");

  const body = (await req.json()) as {
    name: string;
    code: string;
    description?: string;
    status?: ProjectStatus;
    startDate?: string;
    dueDate?: string;
    tags?: string;
    coverColor?: string;
  };

  if (!body.name || !body.code) return badRequest("Name and code are required");

  // Resolve the first workspace the user belongs to (admins use any workspace).
  const membership = await db.workspaceMember.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (!membership) {
    // bootstrap a personal workspace
    const ws = await db.workspace.create({ data: { name: `${user.name}'s Studio`, slug: `studio-${user.id.slice(-6)}` } });
    await db.workspaceMember.create({ data: { workspaceId: ws.id, userId: user.id, role: user.role } });
    return POST(req);
  }

  const project = await db.project.create({
    data: {
      workspaceId: membership.workspaceId,
      name: body.name,
      code: body.code,
      description: body.description ?? null,
      status: body.status ?? "PLANNING",
      ownerId: user.id,
      startDate: body.startDate ? new Date(body.startDate) : null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      tags: body.tags ?? null,
      coverColor: body.coverColor ?? "violet",
    },
    include: { owner: { select: { id: true, name: true, avatar: true } } },
  });

  await logActivity({
    userId: user.id,
    workspaceId: membership.workspaceId,
    action: "project.create",
    entityType: "project",
    entityId: project.id,
    entityName: project.name,
  });

  return created(project);
}
