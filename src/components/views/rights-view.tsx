"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import type { RightsRecord, Performer } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ScrollText, Plus, Loader2, Globe, Calendar, MapPin, FileCheck2, Pencil, Trash2 } from "lucide-react";
import { PageHeader, EmptyState, formatDate } from "@/components/shared";
import { ApprovalStatusBadge } from "@/components/status-badges";
import { USAGE_TYPE_LABELS, PERFORMER_TYPE_LABELS, type UsageType, type ApprovalStatus } from "@/lib/constants";
import { useAuth } from "@/hooks/use-auth";
import { hasPermission } from "@/lib/constants";
import { toast } from "sonner";

export function RightsView() {
  const { user } = useAuth();
  const canManage = user ? hasPermission(user.role, "rights:manage") : false;
  const [status, setStatus] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<RightsRecord | null>(null);

  const { data: rights, isLoading } = useQuery({
    queryKey: ["rights", status],
    queryFn: () => {
      const params = new URLSearchParams();
      if (status !== "ALL") params.set("status", status);
      return api.get<RightsRecord[]>(`/api/rights?${params.toString()}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rights & Usage Records"
        description="Structured usage conditions for performers and approvals."
        icon={ScrollText}
        actions={canManage && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Record</Button>}
      />

      <div className="flex flex-wrap gap-2">
        {["ALL", "PENDING", "APPROVED", "REJECTED"].map((s) => (
          <Button key={s} variant={status === s ? "default" : "outline"} size="sm" onClick={() => setStatus(s)}>
            {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !rights || rights.length === 0 ? (
        <EmptyState icon={ScrollText} illustration="approval" title="No rights records" description={canManage ? "Create a usage condition record for a performer." : "No rights records found."} />
      ) : (
        <div className="rounded-lg border">
          <ScrollArea className="max-h-[70vh]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Performer</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Territory</TableHead>
                  <TableHead className="hidden md:table-cell">Period</TableHead>
                  <TableHead className="hidden lg:table-cell">Media</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-20" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rights.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={r.performer?.avatarUrl ?? undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">{r.performer?.name?.slice(0, 2).toUpperCase() ?? "??"}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{r.performer?.name ?? "—"}</p>
                          <p className="text-xs text-muted-foreground">{r.performer ? PERFORMER_TYPE_LABELS[r.performer.type] : ""}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{USAGE_TYPE_LABELS[r.usageType]}</Badge></TableCell>
                    <TableCell className="text-sm">{r.territory ?? "—"}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{formatDate(r.usagePeriodStart)} → {formatDate(r.usagePeriodEnd)}</TableCell>
                    <TableCell className="hidden max-w-[200px] truncate text-sm text-muted-foreground lg:table-cell">{r.media ?? "—"}</TableCell>
                    <TableCell><ApprovalStatusBadge status={r.status} /></TableCell>
                    {canManage && (
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditRecord(r)}><Pencil className="h-3.5 w-3.5" /></Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      )}

      <CreateRightsDialog open={createOpen} onOpenChange={setCreateOpen} />
      <EditRightsDialog record={editRecord} onClose={() => setEditRecord(null)} />
    </div>
  );
}

function CreateRightsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    performerId: "", usageType: "INTERNAL" as UsageType, territory: "", usagePeriodStart: "", usagePeriodEnd: "",
    media: "", status: "PENDING" as ApprovalStatus, notes: "",
  });
  const [saving, setSaving] = useState(false);

  const { data: performers } = useQuery({ queryKey: ["performers", "", "ALL"], queryFn: () => api.get<Performer[]>("/api/performers") });

  async function handleSave() {
    if (!form.performerId) { toast.error("Select a performer"); return; }
    setSaving(true);
    try {
      await api.post("/api/rights", {
        ...form,
        territory: form.territory || undefined,
        usagePeriodStart: form.usagePeriodStart || undefined,
        usagePeriodEnd: form.usagePeriodEnd || undefined,
        media: form.media || undefined,
        notes: form.notes || undefined,
      });
      toast.success("Rights record created");
      qc.invalidateQueries({ queryKey: ["rights"] });
      setForm({ performerId: "", usageType: "INTERNAL", territory: "", usagePeriodStart: "", usagePeriodEnd: "", media: "", status: "PENDING", notes: "" });
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to create");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New rights record</DialogTitle>
          <DialogDescription>Record structured usage conditions for a performer.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="space-y-1.5">
            <Label>Performer</Label>
            <Select value={form.performerId} onValueChange={(v) => setForm({ ...form, performerId: v })}>
              <SelectTrigger><SelectValue placeholder="Select performer" /></SelectTrigger>
              <SelectContent>{performers?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Usage type</Label>
              <Select value={form.usageType} onValueChange={(v) => setForm({ ...form, usageType: v as UsageType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(USAGE_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as ApprovalStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Territory</Label>
            <Input value={form.territory} onChange={(e) => setForm({ ...form, territory: e.target.value })} placeholder="Global, North America…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Period start</Label>
              <Input type="date" value={form.usagePeriodStart} onChange={(e) => setForm({ ...form, usagePeriodStart: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Period end</Label>
              <Input type="date" value={form.usagePeriodEnd} onChange={(e) => setForm({ ...form, usagePeriodEnd: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Media / channels</Label>
            <Input value={form.media} onChange={(e) => setForm({ ...form, media: e.target.value })} placeholder="Streaming VOD, Social…" />
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditRightsDialog({ record, onClose }: { record: RightsRecord | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Partial<RightsRecord>>({});
  const [saving, setSaving] = useState(false);

  // sync when record changes
  useEffect(() => { if (record) setForm(record); }, [record]);

  async function handleSave() {
    if (!record) return;
    setSaving(true);
    try {
      await api.patch(`/api/rights/${record.id}`, {
        usageType: form.usageType,
        territory: form.territory,
        usagePeriodStart: form.usagePeriodStart,
        usagePeriodEnd: form.usagePeriodEnd,
        media: form.media,
        status: form.status,
        notes: form.notes,
      });
      toast.success("Rights record updated");
      qc.invalidateQueries({ queryKey: ["rights"] });
      onClose();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to update");
    } finally {
      setSaving(false);
    }
  }

  if (!record) return null;

  return (
    <Dialog open={!!record} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit rights record</DialogTitle>
          <DialogDescription>{record.performer?.name}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Usage type</Label>
              <Select value={form.usageType ?? record.usageType} onValueChange={(v) => setForm({ ...form, usageType: v as UsageType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(USAGE_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status ?? record.status} onValueChange={(v) => setForm({ ...form, status: v as ApprovalStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Territory</Label>
            <Input defaultValue={record.territory ?? ""} onChange={(e) => setForm({ ...form, territory: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Media / channels</Label>
            <Input defaultValue={record.media ?? ""} onChange={(e) => setForm({ ...form, media: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea defaultValue={record.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
