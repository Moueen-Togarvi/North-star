import { db } from "@/lib/db";
import { hashPassword, getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound, hasPermission, toSafeUser } from "@/lib/api";
import type { Role } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const body = (await req.json()) as Partial<{
    name: string;
    email: string;
    role: Role;
    title: string;
    phone: string;
    active: boolean;
    password: string;
    avatar: string;
  }>;

  // Users can edit themselves; only admins can change role/active or edit others.
  const isSelf = user.id === id;
  if (!isSelf && !hasPermission(user.role, "users:manage")) return badRequest("Not permitted");

  const existing = await db.user.findUnique({ where: { id } });
  if (!existing) return notFound("User not found");

  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.email !== undefined) data.email = body.email.toLowerCase().trim();
  if (body.title !== undefined) data.title = body.title;
  if (body.phone !== undefined) data.phone = body.phone;
  if (body.avatar !== undefined) data.avatar = body.avatar;
  if (body.password) data.password = hashPassword(body.password);

  if (body.role !== undefined && hasPermission(user.role, "users:manage")) data.role = body.role;
  if (body.active !== undefined && hasPermission(user.role, "users:manage")) data.active = body.active;

  const updated = await db.user.update({
    where: { id },
    data,
    select: { id: true, email: true, name: true, role: true, avatar: true, title: true, phone: true, active: true, lastLoginAt: true, createdAt: true },
  });
  return ok(toSafeUser(updated));
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "users:manage")) return badRequest("Not permitted");
  const { id } = await params;
  if (user.id === id) return badRequest("You cannot delete your own account");
  const existing = await db.user.findUnique({ where: { id } });
  if (!existing) return notFound("User not found");
  await db.user.delete({ where: { id } });
  return ok({ ok: true });
}
