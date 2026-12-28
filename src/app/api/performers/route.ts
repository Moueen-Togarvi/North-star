import type { PerformerStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, logActivity, hasPermission, qs } from "@/lib/api";
import type { PerformerType } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const q = qs(req, "q");
  const type = qs(req, "type");
  const status = qs(req, "status");

  const performers = await db.performer.findMany({
    where: {
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { representative: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] } : {}),
      ...(type ? { type: type as PerformerType } : {}),
      ...(status ? { status: status as PerformerStatus } : {}),
    },
    include: { _count: { select: { rights: true, items: true, approvals: true } } },
    orderBy: { createdAt: "desc" },
  });
  return ok(performers);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "performers:manage")) return badRequest("Not permitted");

  const body = (await req.json()) as {
    name: string;
    type?: PerformerType;
    email?: string;
    phone?: string;
    representative?: string;
    representativeEmail?: string;
    status?: string;
    bio?: string;
    avatarUrl?: string;
    location?: string;
    tags?: string;
  };

  if (!body.name) return badRequest("Name is required");

  const membership = await db.workspaceMember.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
  if (!membership) return badRequest("No workspace available");

  const performer = await db.performer.create({
    data: {
      workspaceId: membership.workspaceId,
      name: body.name,
      type: body.type ?? "ACTOR",
      email: body.email ?? null,
      phone: body.phone ?? null,
      representative: body.representative ?? null,
      representativeEmail: body.representativeEmail ?? null,
      status: (body.status as PerformerStatus) ?? "PENDING",
      bio: body.bio ?? null,
      avatarUrl: body.avatarUrl ?? null,
      location: body.location ?? null,
      tags: body.tags ?? null,
    },
    include: { _count: { select: { rights: true, items: true, approvals: true } } },
  });

  await logActivity({
    userId: user.id,
    workspaceId: membership.workspaceId,
    action: "performer.create",
    entityType: "performer",
    entityId: performer.id,
    entityName: performer.name,
  });

  return created(performer);
}
