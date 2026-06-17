import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, qs } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const entityType = qs(req, "entityType");
  const entityId = qs(req, "entityId");
  if (!entityType || !entityId) return ok([]);

  const comments = await db.comment.findMany({
    where: { entityType, entityId },
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "asc" },
  });
  return ok(comments);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = (await req.json()) as { entityType: string; entityId: string; content: string };
  if (!body.entityType || !body.entityId || !body.content?.trim()) return badRequest("entityType, entityId and content are required");

  const comment = await db.comment.create({
    data: {
      userId: user.id,
      entityType: body.entityType,
      entityId: body.entityId,
      content: body.content.trim(),
    },
    include: { user: { select: { id: true, name: true, avatar: true } } },
  });
  return created(comment);
}
