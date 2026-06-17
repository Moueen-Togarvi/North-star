"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BarChart3, Download, FileText, Loader2, FileSpreadsheet, FolderKanban, Users, FileCheck2, Images,
} from "lucide-react";
import { PageHeader, formatDate, formatBytes } from "@/components/shared";
import { ProjectStatusBadge, ApprovalStatusBadge, PerformerStatusBadge } from "@/components/status-badges";
import { USAGE_TYPE_LABELS, PERFORMER_TYPE_LABELS, PROJECT_STATUS_META } from "@/lib/constants";
import { toast } from "sonner";

type ReportType = "projects" | "performers" | "approvals" | "assets";

const REPORTS: { id: ReportType; label: string; description: string; icon: typeof FolderKanban }[] = [
  { id: "projects", label: "Project Status Report", description: "All projects with item/asset/approval counts and status.", icon: FolderKanban },
  { id: "performers", label: "Performer Usage Report", description: "Performers with assigned items, approvals and rights records.", icon: Users },
  { id: "approvals", label: "Approval Status Report", description: "Approval requests with usage conditions and decisions.", icon: FileCheck2 },
  { id: "assets", label: "Asset Inventory Report", description: "All media assets with type, size and project.", icon: Images },
];

export function ReportsView() {
  const [type, setType] = useState<ReportType>("projects");

  const { data: report, isLoading } = useQuery({
    queryKey: ["report", type],
    queryFn: () => api.get<{ type: string; generatedAt: string; rows: Record<string, unknown>[] }>(`/api/reports?type=${type}`),
  });

  async function downloadCsv() {
    try {
      const res = await fetch(`/api/export?type=${type}`, { credentials: "same-origin" });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-report.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    }
  }

  function downloadClientPdf() {
    if (!report?.rows.length) {
      toast.error("No data to export");
      return;
    }
    import("jspdf").then(({ jsPDF }) => {
      import("jspdf-autotable").then((autoTableMod) => {
        const autoTable = (autoTableMod as { default: (doc: unknown, opts: unknown) => void }).default;
        const doc = new jsPDF({ orientation: "landscape" });
        const meta = REPORTS.find((r) => r.id === type)!;

        // Header
        doc.setFillColor(124, 58, 237);
        doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("NorthStar — Media Production Asset Management", 14, 10);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(meta.label, 14, 17);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);

        const rows = report.rows;
        const headers = Object.keys(rows[0]);
        const body = rows.map((r) => headers.map((h) => {
          const v = r[h];
          if (v === null || v === undefined) return "";
          if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return formatDate(v);
          return String(v);
        }));

        autoTable(doc, {
          startY: 30,
          head: [headers],
          body,
          styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
          headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 7 },
          alternateRowStyles: { fillColor: [245, 243, 255] },
          margin: { left: 10, right: 10 },
        });

        doc.save(`${type}-report.pdf`);
        toast.success("PDF downloaded (client-side)");
      });
    }).catch(() => toast.error("PDF generation failed"));
  }

  // Server-side PDF: fetches a professionally formatted PDF from the server.
  async function downloadServerPdf() {
    try {
      toast.loading("Generating server-side PDF…", { id: "pdf-gen" });
      const res = await fetch(`/api/export/pdf?type=${type}`, { credentials: "same-origin" });
      if (!res.ok) throw new Error("Server PDF export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Server-side PDF downloaded", { id: "pdf-gen" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Server PDF export failed", { id: "pdf-gen" });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Export"
        description="Generate and export project, performer, approval and asset reports."
        icon={BarChart3}
        actions={
          <>
            <Button variant="outline" onClick={downloadCsv} disabled={isLoading}>
              <FileSpreadsheet className="mr-2 h-4 w-4" /> CSV
            </Button>
            <Button onClick={downloadServerPdf} disabled={isLoading} title="Download a professionally formatted PDF generated on the server">
              <FileText className="mr-2 h-4 w-4" /> PDF
            </Button>
            <Button variant="ghost" size="sm" onClick={downloadClientPdf} disabled={isLoading} title="Quick client-side PDF export" className="text-xs">
              Quick PDF
            </Button>
          </>
        }
      />

      {/* Report selector */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {REPORTS.map((r) => (
          <button key={r.id} onClick={() => setType(r.id)} className="text-left">
            <Card className={`transition-all hover:shadow-md ${type === r.id ? "border-primary ring-2 ring-primary/20" : ""}`}>
              <CardContent className="p-4">
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <r.icon className="h-4.5 w-4.5" />
                </div>
                <p className="text-sm font-semibold">{r.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{r.description}</p>
              </CardContent>
            </Card>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="h-4 w-4 text-primary" />
                {REPORTS.find((r) => r.id === type)?.label}
              </CardTitle>
              <CardDescription>
                {report ? `${report.rows.length} records · generated ${formatDate(report.generatedAt)}` : "Loading…"}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={downloadCsv}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : !report?.rows.length ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No data for this report.</p>
          ) : (
            <ScrollArea className="max-h-[55vh]">
              <ReportTable type={type} rows={report.rows} />
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ReportTable({ type, rows }: { type: ReportType; rows: Record<string, unknown>[] }) {
  if (type === "projects") {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Status</TableHead>
            <TableHead>Owner</TableHead><TableHead className="hidden md:table-cell">Due</TableHead>
            <TableHead className="text-center">Items</TableHead><TableHead className="text-center">Assets</TableHead><TableHead className="text-center">Approvals</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={String(r.id)}>
              <TableCell className="font-mono text-xs">{String(r.code)}</TableCell>
              <TableCell className="font-medium">{String(r.name)}</TableCell>
              <TableCell><ProjectStatusBadge status={String(r.status) as keyof typeof PROJECT_STATUS_META} /></TableCell>
              <TableCell className="text-sm">{String(r.owner)}</TableCell>
              <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{formatDate(r.startDate as string)} → {formatDate(r.dueDate as string)}</TableCell>
              <TableCell className="text-center">{String(r.items)}</TableCell>
              <TableCell className="text-center">{String(r.assets)}</TableCell>
              <TableCell className="text-center">{String(r.approvals)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }
  if (type === "performers") {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead>
            <TableHead className="hidden md:table-cell">Representative</TableHead>
            <TableHead className="text-center">Items</TableHead><TableHead className="text-center">Approvals</TableHead>
            <TableHead className="text-center">Rights</TableHead><TableHead className="text-center">Approved</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={String(r.id)}>
              <TableCell className="font-medium">{String(r.name)}</TableCell>
              <TableCell className="text-sm">{PERFORMER_TYPE_LABELS[String(r.type) as keyof typeof PERFORMER_TYPE_LABELS]}</TableCell>
              <TableCell><PerformerStatusBadge status={String(r.status)} /></TableCell>
              <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{String(r.representative ?? "—")}</TableCell>
              <TableCell className="text-center">{String(r.assignedItems)}</TableCell>
              <TableCell className="text-center">{String(r.approvalRequests)}</TableCell>
              <TableCell className="text-center">{String(r.rightsRecords)}</TableCell>
              <TableCell className="text-center"><Badge variant="outline" className="bg-emerald-50 text-emerald-700">{String(r.rightsApproved)}</Badge></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }
  if (type === "approvals") {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead><TableHead>Project</TableHead><TableHead>Performer</TableHead>
            <TableHead>Status</TableHead><TableHead>Usage</TableHead>
            <TableHead className="hidden lg:table-cell">Territory</TableHead><TableHead className="hidden xl:table-cell">Decided</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={String(r.id)}>
              <TableCell className="max-w-[220px] truncate font-medium">{String(r.title)}</TableCell>
              <TableCell className="text-sm">{String(r.projectCode)}</TableCell>
              <TableCell className="text-sm">{String(r.performer)}</TableCell>
              <TableCell><ApprovalStatusBadge status={String(r.status) as never} /></TableCell>
              <TableCell><Badge variant="outline" className="text-xs">{USAGE_TYPE_LABELS[String(r.usageType) as keyof typeof USAGE_TYPE_LABELS]}</Badge></TableCell>
              <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{String(r.territory ?? "—")}</TableCell>
              <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">{formatDate(r.decidedAt as string)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }
  // assets
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead><TableHead>Type</TableHead>
          <TableHead className="text-right">Size</TableHead>
          <TableHead className="hidden md:table-cell">Project</TableHead>
          <TableHead className="hidden lg:table-cell">Uploaded by</TableHead>
          <TableHead>Created</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={String(r.id)}>
            <TableCell className="font-medium">{String(r.name)}</TableCell>
            <TableCell><Badge variant="outline" className="text-xs">{String(r.type)}</Badge></TableCell>
            <TableCell className="text-right text-sm">{formatBytes(Number(r.size))}</TableCell>
            <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{String(r.project)}</TableCell>
            <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{String(r.uploadedBy)}</TableCell>
            <TableCell className="text-sm text-muted-foreground">{formatDate(r.createdAt as string)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
