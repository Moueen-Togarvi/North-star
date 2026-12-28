import { db } from "@/lib/db";
import { seedDemoData, DEMO_SLUG } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, forbidden, logActivity } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return unauthorized("Sign in required");
  if (user.role !== "ADMIN") return forbidden("Admin only");

  if (await db.workspace.findUnique({ where: { slug: DEMO_SLUG } })) {
    return badRequest("The demo workspace already exists");
  }
  const result = await seedDemoData();
  await logActivity({
    userId: user.id,
    action: "demo.seed",
    entityType: "workspace",
    entityId: result.workspaceId,
    entityName: "NorthStar Studio",
  });
  return ok(result);
}
