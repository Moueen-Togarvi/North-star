import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const [projects, items, approvals, assets, performers, recentActivity, pendingApprovals] =
    await Promise.all([
      db.project.groupBy({ by: ["status"], _count: true }),
      db.item.groupBy({ by: ["status"], _count: true }),
      db.approvalRequest.groupBy({ by: ["status"], _count: true }),
      db.asset.groupBy({ by: ["type"], _count: true, _sum: { size: true } }),
      db.performer.groupBy({ by: ["status"], _count: true }),
      db.activityLog.findMany({
        take: 12,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, name: true, avatar: true } } },
      }),
      db.approvalRequest.findMany({
        where: { status: "PENDING" },
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          project: { select: { id: true, name: true, code: true } },
          performer: { select: { id: true, name: true, avatarUrl: true } },
          requester: { select: { id: true, name: true, avatar: true } },
        },
      }),
    ]);

  const byStatus = (rows: { status: string; _count: number }[]) =>
    Object.fromEntries(rows.map((r) => [r.status, r._count]));

  const projectCount = projects.reduce((s, r) => s + r._count, 0);
  const itemCount = items.reduce((s, r) => s + r._count, 0);
  const approvalCount = approvals.reduce((s, r) => s + r._count, 0);
  const assetCount = assets.reduce((s, r) => s + r._count, 0);
  const performerCount = performers.reduce((s, r) => s + r._count, 0);
  const totalSize = assets.reduce((s, r) => s + (r._sum.size ?? 0), 0);

  return ok({
    projects: { total: projectCount, byStatus: byStatus(projects) },
    items: { total: itemCount, byStatus: byStatus(items) },
    approvals: {
      total: approvalCount,
      pending: approvals.find((a) => a.status === "PENDING")?._count ?? 0,
      approved: approvals.find((a) => a.status === "APPROVED")?._count ?? 0,
      rejected: approvals.find((a) => a.status === "REJECTED")?._count ?? 0,
      revision: approvals.find((a) => a.status === "REVISION_REQUESTED")?._count ?? 0,
    },
    assets: {
      total: assetCount,
      byType: Object.fromEntries(assets.map((a) => [a.type, a._count])),
      totalSize,
    },
    performers: {
      total: performerCount,
      active: performers.find((p) => p.status === "ACTIVE")?._count ?? 0,
      pending: performers.find((p) => p.status === "PENDING")?._count ?? 0,
    },
    recentActivity,
    pendingApprovals,
  });
}
