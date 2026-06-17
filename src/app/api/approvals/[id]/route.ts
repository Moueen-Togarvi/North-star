import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, notFound } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const approval = await db.approvalRequest.findUnique({
    where: { id },
    include: {
      project: { select: { id: true, name: true, code: true } },
      item: { select: { id: true, name: true } },
      performer: { select: { id: true, name: true, avatarUrl: true, type: true, email: true } },
      requester: { select: { id: true, name: true, avatar: true } },
      reviewer: { select: { id: true, name: true, avatar: true } },
      rights: true,
    },
  });
  if (!approval) return notFound("Approval not found");
  return ok(approval);
}
