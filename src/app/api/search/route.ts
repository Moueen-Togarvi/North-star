import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, qs } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Unified search across projects, items, performers, approvals and assets.
// Returns lightweight results suitable for a command palette.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const q = (qs(req, "q") ?? "").trim();
  if (q.length < 1) return ok({ results: [] });

  const take = 6;
  const where = { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] };

  const [projects, items, performers, approvals, assets] = await Promise.all([
    db.project.findMany({
      where: { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { code: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] },
      select: { id: true, name: true, code: true, status: true },
      take,
    }),
    db.item.findMany({
      where: { name: { contains: q, mode: "insensitive" as const } },
      select: { id: true, name: true, status: true, type: true, project: { select: { id: true, code: true } } },
      take,
    }),
    db.performer.findMany({
      where: { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { representative: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] },
      select: { id: true, name: true, type: true, status: true, avatarUrl: true },
      take,
    }),
    db.approvalRequest.findMany({
      where: { title: { contains: q, mode: "insensitive" as const } },
      select: { id: true, title: true, status: true, project: { select: { id: true, code: true } } },
      take,
    }),
    db.asset.findMany({
      where: { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { originalName: { contains: q, mode: "insensitive" as const } }, { tags: { contains: q, mode: "insensitive" as const } }] },
      select: { id: true, name: true, type: true, thumbnailUrl: true, project: { select: { id: true, code: true } } },
      take,
    }),
  ]);

  // `where` is reused conceptually; silence unused by referencing
  void where;

  const results = [
    ...projects.map((p) => ({ kind: "project" as const, id: p.id, label: p.name, sub: p.code, status: p.status, view: "projects" as const })),
    ...items.map((i) => ({ kind: "item" as const, id: i.id, label: i.name, sub: i.project?.code ?? "", status: i.status, view: "workflow" as const })),
    ...performers.map((p) => ({ kind: "performer" as const, id: p.id, label: p.name, sub: p.type, status: p.status, avatar: p.avatarUrl, view: "performers" as const })),
    ...approvals.map((a) => ({ kind: "approval" as const, id: a.id, label: a.title, sub: a.project?.code ?? "", status: a.status, view: "approvals" as const })),
    ...assets.map((a) => ({ kind: "asset" as const, id: a.id, label: a.name, sub: a.type, status: null, thumbnail: a.thumbnailUrl, view: "assets" as const })),
  ];

  return ok({ results, total: results.length });
}
