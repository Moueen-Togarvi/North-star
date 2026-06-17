import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, hasPermission, qs } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "reports:view")) return badRequest("Not permitted");

  const type = qs(req, "type") ?? "projects";

  if (type === "projects") {
    const projects = await db.project.findMany({
      include: {
        owner: { select: { id: true, name: true } },
        _count: { select: { items: true, assets: true, approvals: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    const items = await db.item.groupBy({ by: ["projectId", "status"], _count: true });
    const itemMap = new Map<string, Record<string, number>>();
    for (const r of items) {
      const m = itemMap.get(r.projectId) ?? {};
      m[r.status] = r._count;
      itemMap.set(r.projectId, m);
    }
    return ok({
      type,
      generatedAt: new Date().toISOString(),
      rows: projects.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        status: p.status,
        owner: p.owner?.name ?? "—",
        startDate: p.startDate,
        dueDate: p.dueDate,
        items: p._count.items,
        assets: p._count.assets,
        approvals: p._count.approvals,
        itemStatus: itemMap.get(p.id) ?? {},
        tags: p.tags,
      })),
    });
  }

  if (type === "performers") {
    const performers = await db.performer.findMany({
      include: {
        _count: { select: { rights: true, items: true, approvals: true } },
        rights: { select: { status: true, usageType: true } },
      },
      orderBy: { name: "asc" },
    });
    return ok({
      type,
      generatedAt: new Date().toISOString(),
      rows: performers.map((p) => {
        const approved = p.rights.filter((r) => r.status === "APPROVED").length;
        const pending = p.rights.filter((r) => r.status === "PENDING").length;
        return {
          id: p.id,
          name: p.name,
          type: p.type,
          status: p.status,
          email: p.email,
          representative: p.representative,
          location: p.location,
          assignedItems: p._count.items,
          approvalRequests: p._count.approvals,
          rightsRecords: p._count.rights,
          rightsApproved: approved,
          rightsPending: pending,
        };
      }),
    });
  }

  if (type === "approvals") {
    const approvals = await db.approvalRequest.findMany({
      include: {
        project: { select: { id: true, name: true, code: true } },
        performer: { select: { id: true, name: true } },
        requester: { select: { id: true, name: true } },
        reviewer: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok({
      type,
      generatedAt: new Date().toISOString(),
      rows: approvals.map((a) => ({
        id: a.id,
        title: a.title,
        project: a.project?.name ?? "—",
        projectCode: a.project?.code ?? "—",
        performer: a.performer?.name ?? "—",
        requester: a.requester?.name ?? "—",
        reviewer: a.reviewer?.name ?? "—",
        status: a.status,
        usageType: a.usageType,
        territory: a.territory,
        usagePeriodStart: a.usagePeriodStart,
        usagePeriodEnd: a.usagePeriodEnd,
        media: a.media,
        createdAt: a.createdAt,
        decidedAt: a.decidedAt,
        dueDate: a.dueDate,
      })),
    });
  }

  if (type === "assets") {
    const assets = await db.asset.findMany({
      include: {
        project: { select: { id: true, name: true, code: true } },
        item: { select: { id: true, name: true } },
        uploadedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok({
      type,
      generatedAt: new Date().toISOString(),
      rows: assets.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        mimeType: a.mimeType,
        size: a.size,
        project: a.project?.name ?? "—",
        item: a.item?.name ?? "—",
        uploadedBy: a.uploadedBy?.name ?? "—",
        createdAt: a.createdAt,
      })),
    });
  }

  return badRequest("Unknown report type");
}
