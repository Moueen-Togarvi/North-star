import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { badRequest, unauthorized, hasPermission, qs } from "@/lib/api";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/export/pdf?type=projects|performers|approvals|assets
// Generates a server-side PDF report and returns it as a download.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "reports:view")) return badRequest("Not permitted");

  const type = qs(req, "type") ?? "projects";
  const doc = new jsPDF({ orientation: "landscape" });

  // ---- Header band ----
  doc.setFillColor(124, 58, 237); // violet-600
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("NorthStar — Media Production Asset Management", 14, 10);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const meta = REPORT_META[type] ?? REPORT_META.projects;
  doc.text(meta.label, 14, 17);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);

  // ---- Footer with page numbers ----
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Page ${i} of ${pageCount} · NorthStar MPAM · Confidential`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  if (type === "projects") {
    const projects = await db.project.findMany({
      include: { owner: { select: { name: true } }, _count: { select: { items: true, assets: true, approvals: true } } },
      orderBy: { updatedAt: "desc" },
    });
    autoTable(doc, {
      startY: 30,
      head: [["Code", "Name", "Status", "Owner", "Start", "Due", "Items", "Assets", "Approvals", "Tags"]],
      body: projects.map((p) => [
        p.code,
        p.name,
        p.status.replace(/_/g, " "),
        p.owner?.name ?? "—",
        p.startDate ? p.startDate.toISOString().split("T")[0] : "—",
        p.dueDate ? p.dueDate.toISOString().split("T")[0] : "—",
        String(p._count.items),
        String(p._count.assets),
        String(p._count.approvals),
        p.tags ?? "—",
      ]),
      styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
      headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 7 },
      alternateRowStyles: { fillColor: [245, 243, 255] },
      margin: { left: 10, right: 10 },
    });
  } else if (type === "performers") {
    const performers = await db.performer.findMany({
      include: { _count: { select: { rights: true, items: true, approvals: true } } },
      orderBy: { name: "asc" },
    });
    autoTable(doc, {
      startY: 30,
      head: [["Name", "Type", "Status", "Email", "Representative", "Location", "Items", "Approvals", "Rights"]],
      body: performers.map((p) => [
        p.name,
        p.type.replace(/_/g, " "),
        p.status,
        p.email ?? "—",
        p.representative ?? "—",
        p.location ?? "—",
        String(p._count.items),
        String(p._count.approvals),
        String(p._count.rights),
      ]),
      styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
      headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 7 },
      alternateRowStyles: { fillColor: [245, 243, 255] },
      margin: { left: 10, right: 10 },
    });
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
    autoTable(doc, {
      startY: 30,
      head: [["Title", "Project", "Performer", "Status", "Usage", "Territory", "Period", "Requester", "Reviewer", "Created"]],
      body: approvals.map((a) => [
        a.title,
        a.project?.code ?? "—",
        a.performer?.name ?? "—",
        a.status.replace(/_/g, " "),
        a.usageType.replace(/_/g, " "),
        a.territory ?? "—",
        a.usagePeriodStart && a.usagePeriodEnd
          ? `${a.usagePeriodStart.toISOString().split("T")[0]} → ${a.usagePeriodEnd.toISOString().split("T")[0]}`
          : "—",
        a.requester?.name ?? "—",
        a.reviewer?.name ?? "—",
        a.createdAt.toISOString().split("T")[0],
      ]),
      styles: { fontSize: 6.5, cellPadding: 1.5, overflow: "linebreak" },
      headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 7 },
      alternateRowStyles: { fillColor: [245, 243, 255] },
      margin: { left: 10, right: 10 },
    });
  } else if (type === "assets") {
    const assets = await db.asset.findMany({
      include: {
        project: { select: { name: true } },
        uploadedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    autoTable(doc, {
      startY: 30,
      head: [["Name", "Type", "MIME", "Size", "Project", "Uploaded By", "Created", "Tags"]],
      body: assets.map((a) => [
        a.name,
        a.type,
        a.mimeType,
        formatBytes(a.size),
        a.project?.name ?? "—",
        a.uploadedBy?.name ?? "—",
        a.createdAt.toISOString().split("T")[0],
        a.tags ?? "—",
      ]),
      styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
      headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 7 },
      alternateRowStyles: { fillColor: [245, 243, 255] },
      margin: { left: 10, right: 10 },
    });
  } else {
    return badRequest("Unknown report type");
  }

  const pdfBytes = doc.output("arraybuffer");
  return new Response(new Uint8Array(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${type}-report.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const REPORT_META: Record<string, { label: string }> = {
  projects: { label: "Project Status Report" },
  performers: { label: "Performer Usage Report" },
  approvals: { label: "Approval Status Report" },
  assets: { label: "Asset Inventory Report" },
};
