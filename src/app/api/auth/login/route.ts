import { db } from "@/lib/db";
import { hashPassword, verifyPassword, createSession } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo-accounts";
import { ok, badRequest, unauthorized, logActivity } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD while there are only demo users.
async function ensureInitialAdmin() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || (await db.user.count({ where: { NOT: { email: { endsWith: "@demo.local" } } } })) > 0) return;
  await db.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Studio Admin", password: hashPassword(password), role: "ADMIN", title: "Operations Lead" },
  });
}

// Creates or restores a demo account when it is used with the demo password.
async function ensureDemoAccount(email: string, password: string) {
  const demo = DEMO_ACCOUNTS.find((a) => a.email === email);
  if (!demo || !DEMO_PASSWORD || password !== DEMO_PASSWORD) return;
  const existing = await db.user.findUnique({ where: { email } });
  if (existing?.active && existing.role === demo.role && verifyPassword(password, existing.password)) return;
  const account = { password: hashPassword(password), role: demo.role, active: true };
  await db.user.upsert({
    where: { email },
    update: account,
    create: { ...account, email, name: demo.name, title: demo.title },
  });
}

export async function POST(req: Request) {
  const { email, password } = (await req.json()) as { email?: string; password?: string };
  if (!email || !password) return badRequest("Email and password are required");

  const normalizedEmail = email.toLowerCase().trim();
  if (!DEMO_PASSWORD && normalizedEmail.endsWith("@demo.local")) return unauthorized("Invalid credentials");

  await ensureInitialAdmin();
  await ensureDemoAccount(normalizedEmail, password);
  const user = await db.user.findUnique({ where: { email: normalizedEmail } });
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
