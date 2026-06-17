import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { badRequest, unauthorized, hasPermission, qs } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = v instanceof Date ? v.toISOString() : String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(headers: string[], rows: Record<string, unknown>[]): string {
  const head = headers.join(",");
  const body = rows
    .map((r) => headers.map((h) => csvCell(r[h])).join(","))
    .join("\n");
  return `${head}\n${body}`;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "reports:view")) return badRequest("Not permitted");

  const type = qs(req, "type") ?? "projects";

  let headers: string[];
  let rows: Record<string, unknown>[];
  let filename: string;

  if (type === "projects") {
    const projects = await db.project.findMany({
      include: { owner: { select: { name: true } }, _count: { select: { items: true, assets: true, approvals: true } } },
      orderBy: { updatedAt: "desc" },
    });
    headers = ["Code", "Name", "Status", "Owner", "Start Date", "Due Date", "Items", "Assets", "Approvals", "Tags"];
    rows = projects.map((p) => ({
      Code: p.code,
      Name: p.name,
      Status: p.status,
      Owner: p.owner?.name ?? "",
      "Start Date": p.startDate?.toISOString().split("T")[0] ?? "",
      "Due Date": p.dueDate?.toISOString().split("T")[0] ?? "",
      Items: p._count.items,
      Assets: p._count.assets,
      Approvals: p._count.approvals,
      Tags: p.tags ?? "",
    }));
    filename = "projects-report.csv";
  } else if (type === "performers") {
    const performers = await db.performer.findMany({
      include: { _count: { select: { rights: true, items: true, approvals: true } } },
      orderBy: { name: "asc" },
    });
    headers = ["Name", "Type", "Status", "Email", "Representative", "Location", "Assigned Items", "Approval Requests", "Rights Records"];
    rows = performers.map((p) => ({
      Name: p.name,
      Type: p.type,
      Status: p.status,
      Email: p.email ?? "",
      Representative: p.representative ?? "",
      Location: p.location ?? "",
      "Assigned Items": p._count.items,
      "Approval Requests": p._count.approvals,
      "Rights Records": p._count.rights,
    }));
    filename = "performers-report.csv";
  } else if (type === "approvals") {
    const approvals = await db.approvalRequest.findMany({
      include: {
        project: { select: { name: true, code: true } },
        performer: { select: { name: true } },
        requester: { select: { name: true } },
        reviewer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    headers = ["Title", "Project", "Performer", "Status", "Usage Type", "Territory", "Period Start", "Period End", "Requester", "Reviewer", "Created", "Decided"];
    rows = approvals.map((a) => ({
      Title: a.title,
      Project: a.project?.name ?? "",
      Performer: a.performer?.name ?? "",
      Status: a.status,
      "Usage Type": a.usageType,
      Territory: a.territory ?? "",
      "Period Start": a.usagePeriodStart?.toISOString().split("T")[0] ?? "",
      "Period End": a.usagePeriodEnd?.toISOString().split("T")[0] ?? "",
      Requester: a.requester?.name ?? "",
      Reviewer: a.reviewer?.name ?? "",
      Created: a.createdAt.toISOString(),
      Decided: a.decidedAt?.toISOString() ?? "",
    }));
    filename = "approvals-report.csv";
  } else if (type === "assets") {
    const assets = await db.asset.findMany({
      include: { project: { select: { name: true } }, uploadedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    headers = ["Name", "Type", "MIME", "Size (bytes)", "Project", "Uploaded By", "Created"];
    rows = assets.map((a) => ({
      Name: a.name,
      Type: a.type,
      MIME: a.mimeType,
      "Size (bytes)": a.size,
      Project: a.project?.name ?? "",
      "Uploaded By": a.uploadedBy?.name ?? "",
      Created: a.createdAt.toISOString(),
    }));
    filename = "assets-report.csv";
  } else {
    return badRequest("Unknown report type");
  }

  const csv = toCsv(headers, rows);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
