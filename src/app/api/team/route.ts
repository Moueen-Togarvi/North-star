import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Lightweight user list for dropdowns (assignees, reviewers).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const users = await db.user.findMany({
    where: { active: true },
    select: { id: true, name: true, email: true, role: true, avatar: true, title: true },
    orderBy: { name: "asc" },
  });
  return ok(users);
}
