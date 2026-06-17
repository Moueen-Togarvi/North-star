import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, hasPermission, qs } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const sceneId = qs(req, "sceneId");
  const shots = await db.shot.findMany({ where: sceneId ? { sceneId } : {}, orderBy: { sortOrder: "asc" } });
  return ok(shots);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");
  const body = (await req.json()) as { sceneId: string; name: string; code: string; description?: string; duration?: string };
  if (!body.sceneId || !body.name || !body.code) return badRequest("sceneId, name and code are required");

  const count = await db.shot.count({ where: { sceneId: body.sceneId } });
  const shot = await db.shot.create({
    data: {
      sceneId: body.sceneId,
      name: body.name,
      code: body.code,
      description: body.description ?? null,
      duration: body.duration ?? null,
      sortOrder: count,
    },
  });
  return created(shot);
}
