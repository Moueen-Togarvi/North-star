import { db } from "@/lib/db";
import { hashPassword, verifyPassword, createSession } from "@/lib/auth";
import { ok, badRequest, unauthorized, logActivity } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD while there are no users.
async function ensureInitialAdmin() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || (await db.user.count()) > 0) return;
  await db.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Studio Admin", password: hashPassword(password), role: "ADMIN", title: "Operations Lead" },
  });
}

export async function POST(req: Request) {
  const { email, password } = (await req.json()) as { email?: string; password?: string };
  if (!email || !password) return badRequest("Email and password are required");

  await ensureInitialAdmin();
  const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user || !user.active) return unauthorized("Invalid credentials");

  if (!verifyPassword(password, user.password)) {
    return unauthorized("Invalid credentials");
  }

  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id, user.role);
  await logActivity({
    userId: user.id,
    workspaceId: null,
    action: "user.login",
    entityType: "user",
    entityId: user.id,
    entityName: user.name,
  });

  return ok({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      title: user.title,
      phone: user.phone,
      active: user.active,
    },
  });
}
