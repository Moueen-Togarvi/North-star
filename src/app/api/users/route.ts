import { db } from "@/lib/db";
import { hashPassword, getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, logActivity, hasPermission, qs, toSafeUser } from "@/lib/api";
import type { Role } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "users:manage")) return badRequest("Not permitted");

  const q = qs(req, "q");
  const users = await db.user.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] } : {},
    select: { id: true, email: true, name: true, role: true, avatar: true, title: true, phone: true, active: true, lastLoginAt: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  return ok(users);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "users:manage")) return badRequest("Not permitted");

  const body = (await req.json()) as { name: string; email: string; role: Role; password?: string; title?: string; phone?: string };
  if (!body.name || !body.email) return badRequest("Name and email are required");
  if (!body.password || body.password.length < 8) return badRequest("Set a password of at least 8 characters");

  const exists = await db.user.findUnique({ where: { email: body.email.toLowerCase().trim() } });
  if (exists) return badRequest("Email already in use");

  const created_user = await db.user.create({
    data: {
      name: body.name,
      email: body.email.toLowerCase().trim(),
      role: body.role,
      title: body.title ?? null,
      phone: body.phone ?? null,
      password: hashPassword(body.password),
    },
    select: { id: true, email: true, name: true, role: true, avatar: true, title: true, phone: true, active: true, lastLoginAt: true, createdAt: true },
  });

  await logActivity({
    userId: user.id,
    action: "user.invite",
    entityType: "user",
    entityId: created_user.id,
    entityName: created_user.name,
  });

  return created(toSafeUser(created_user));
}
