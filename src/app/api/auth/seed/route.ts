import { seedDemoData } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { ok, unauthorized, forbidden, logActivity } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return unauthorized("Sign in required");
  if (user.role !== "ADMIN") return forbidden("Admin only");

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
