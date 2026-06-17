"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import type { ApprovalRequest, Project, Performer } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import { FileCheck2, Plus, Loader2, Search, CheckCircle2, XCircle, RefreshCw, Clock, MapPin, Calendar, Globe, Film } from "lucide-react";
import { PageHeader, EmptyState, formatDate, daysUntil } from "@/components/shared";
import { ApprovalStatusBadge } from "@/components/status-badges";
import { CommentsThread } from "@/components/comments-thread";
import { APPROVAL_STATUS_META, USAGE_TYPE_LABELS, type ApprovalStatus, type UsageType } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { hasPermission } from "@/lib/constants";
import { toast } from "sonner";

export function ApprovalsView() {
  const { user } = useAuth();
  const canCreate = user ? hasPermission(user.role, "approvals:create") : false;
  const canDecide = user ? hasPermission(user.role, "approvals:decide") : false;
  const [status, setStatus] = useState<string>("ALL");
  const [q, setQ] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: approvals, isLoading } = useQuery({
    queryKey: ["approvals", status, q],
    queryFn: () => {
      const params = new URLSearchParams();
      if (status !== "ALL") params.set("status", status);
      if (q) params.set("q", q);
      return api.get<ApprovalRequest[]>(`/api/approvals?${params.toString()}`);
    },
  });

  const counts = (approvals ?? []).reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval Requests"
        description="Talent & rights approval workflow with reviewer decisions."
        icon={FileCheck2}
        actions={canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Request</Button>}
      />

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2">
        <FilterChip label="All" count={approvals?.length ?? 0} active={status === "ALL"} onClick={() => setStatus("ALL")} />
        {Object.entries(APPROVAL_STATUS_META).map(([k, v]) => (
          <FilterChip key={k} label={v.label} count={counts[k] ?? 0} active={status === k} dot={v.dot} onClick={() => setStatus(k)} />
        ))}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search approval requests…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !approvals || approvals.length === 0 ? (
        <EmptyState icon={FileCheck2} illustration="approval" title="No approval requests" description={canCreate ? "Create an approval request to route to a reviewer." : "No approval requests match your filters."} />
      ) : (
        <div className="space-y-2">
          {approvals.map((a) => (
            <ApprovalRow key={a.id} approval={a} onOpen={() => setSelectedId(a.id)} canDecide={canDecide} currentUserId={user?.id} />
          ))}
        </div>
      )}

      <CreateApprovalDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ApprovalDetailSheet approvalId={selectedId} onClose={() => setSelectedId(null)} canDecide={canDecide} currentUserId={user?.id} />
    </div>
  );
}

function FilterChip({ label, count, active, dot, onClick }: { label: string; count: number; active: boolean; dot?: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent"
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />}
      {label}
      <span className={cn("rounded-full px-1.5 text-xs", active ? "bg-primary-foreground/20" : "bg-muted")}>{count}</span>
    </button>
  );
}

function ApprovalRow({ approval, onOpen, canDecide, currentUserId }: { approval: ApprovalRequest; onOpen: () => void; canDecide: boolean; currentUserId?: string }) {
  const due = daysUntil(approval.dueDate);
  const isMyReview = approval.reviewerId === currentUserId;
  return (
    <Card className="cursor-pointer transition-all hover:shadow-md" onClick={onOpen}>
      <CardContent className="flex items-center gap-3 p-3">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarImage src={approval.performer?.avatarUrl ?? undefined} />
          <AvatarFallback className="bg-primary/10 text-primary text-xs">{approval.performer?.name?.slice(0, 2).toUpperCase() ?? "??"}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{approval.title}</p>
            {isMyReview && approval.status === "PENDING" && <Badge variant="secondary" className="bg-violet-100 text-violet-700 text-[10px]">Awaiting your review</Badge>}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {approval.performer?.name ?? "—"} · {approval.project?.code ?? ""} · {USAGE_TYPE_LABELS[approval.usageType]}
          </p>
        </div>
        <div className="hidden items-center gap-3 sm:flex">
          {approval.dueDate && (
            <span className={cn("text-xs", due.tone === "overdue" ? "text-rose-600" : due.tone === "soon" ? "text-amber-600" : "text-muted-foreground")}>
              <Clock className="mr-1 inline h-3 w-3" />{due.label}
            </span>
          )}
          <ApprovalStatusBadge status={approval.status} />
        </div>
        <ApprovalStatusBadge status={approval.status} className="sm:hidden" />
      </CardContent>
    </Card>
  );
}

function CreateApprovalDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    projectId: "", itemId: "", performerId: "", reviewerId: "", title: "", description: "",
    usageType: "BROADCAST" as UsageType, territory: "", usagePeriodStart: "", usagePeriodEnd: "",
    media: "", conditions: "", dueDate: "",
  });
  const [saving, setSaving] = useState(false);

  const { data: projects } = useQuery({ queryKey: ["projects", "", "ALL"], queryFn: () => api.get<Project[]>("/api/projects") });
  const { data: performers } = useQuery({ queryKey: ["performers", "", "ALL"], queryFn: () => api.get<Performer[]>("/api/performers") });
  const { data: team } = useQuery({ queryKey: ["team"], queryFn: () => api.get<{ id: string; name: string }[]>("/api/team") });
  const { data: items } = useQuery({
    queryKey: ["items", form.projectId, ""],
    queryFn: () => api.get<{ id: string; name: string }[]>(`/api/items?projectId=${form.projectId}`),
    enabled: !!form.projectId,
  });

  async function handleSave() {
    if (!form.projectId || !form.title.trim()) { toast.error("Project and title are required"); return; }
    setSaving(true);
    try {
      await api.post("/api/approvals", {
        ...form,
        itemId: form.itemId || undefined,
        performerId: form.performerId || undefined,
        reviewerId: form.reviewerId || undefined,
        description: form.description || undefined,
        territory: form.territory || undefined,
        usagePeriodStart: form.usagePeriodStart || undefined,
        usagePeriodEnd: form.usagePeriodEnd || undefined,
        media: form.media || undefined,
        conditions: form.conditions || undefined,
        dueDate: form.dueDate || undefined,
      });
      toast.success("Approval request created");
      qc.invalidateQueries({ queryKey: ["approvals"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setForm({ projectId: "", itemId: "", performerId: "", reviewerId: "", title: "", description: "", usageType: "BROADCAST", territory: "", usagePeriodStart: "", usagePeriodEnd: "", media: "", conditions: "", dueDate: "" });
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to create");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New approval request</DialogTitle>
          <DialogDescription>Define usage conditions and route to a reviewer.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="space-y-1.5">
            <Label>Project</Label>
            <Select value={form.projectId} onValueChange={(v) => setForm({ ...form, projectId: v, itemId: "" })}>
              <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
              <SelectContent>{projects?.map((p) => <SelectItem key={p.id} value={p.id}>{p.code} — {p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-title">Title</Label>
            <Input id="ap-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Aria Nakamura — Principal performance usage" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-desc">Description</Label>
            <Textarea id="ap-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Performer</Label>
              <Select value={form.performerId} onValueChange={(v) => setForm({ ...form, performerId: v })}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>{performers?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Reviewer</Label>
              <Select value={form.reviewerId} onValueChange={(v) => setForm({ ...form, reviewerId: v })}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>{team?.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          {form.projectId && items && items.length > 0 && (
            <div className="space-y-1.5">
              <Label>Linked item (optional)</Label>
              <Select value={form.itemId} onValueChange={(v) => setForm({ ...form, itemId: v })}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>{items.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Usage conditions</p>
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Usage type</Label>
                  <Select value={form.usageType} onValueChange={(v) => setForm({ ...form, usageType: v as UsageType })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(USAGE_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Due date</Label>
                  <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Territory</Label>
                <Input value={form.territory} onChange={(e) => setForm({ ...form, territory: e.target.value })} placeholder="North America, EMEA" />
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
                <Input value={form.media} onChange={(e) => setForm({ ...form, media: e.target.value })} placeholder="Broadcast TV, Streaming VOD, Social" />
              </div>
              <div className="space-y-1.5">
                <Label>Conditions / notes</Label>
                <Textarea value={form.conditions} onChange={(e) => setForm({ ...form, conditions: e.target.value })} rows={2} placeholder="Credit on request. No use in political content." />
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create request</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ApprovalDetailSheet({ approvalId, onClose, canDecide, currentUserId }: { approvalId: string | null; onClose: () => void; canDecide: boolean; currentUserId?: string }) {
  const qc = useQueryClient();
  const { data: approval } = useQuery({
    queryKey: ["approval", approvalId],
    queryFn: () => api.get<ApprovalRequest & { rights: { id: string; status: string; usageType: string }[] }>(`/api/approvals/${approvalId}`),
    enabled: !!approvalId,
  });

  const [decisionNotes, setDecisionNotes] = useState("");
  const [deciding, setDeciding] = useState(false);

  const decide = useMutation({
    mutationFn: ({ decision, notes }: { decision: ApprovalStatus; notes: string }) =>
      api.post(`/api/approvals/${approvalId}/decision`, { decision, notes }),
    onSuccess: () => {
      toast.success("Decision submitted");
      qc.invalidateQueries({ queryKey: ["approvals"] });
      qc.invalidateQueries({ queryKey: ["approval", approvalId] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["rights"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to submit"),
  });

  const canDecideThis = canDecide && approval?.status === "PENDING" && (currentUserId !== approval?.requesterId);

  return (
    <Sheet open={!!approvalId} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto scrollbar-thin sm:max-w-xl">
        {approval ? (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2">
                <ApprovalStatusBadge status={approval.status} />
              </div>
              <SheetTitle className="text-lg">{approval.title}</SheetTitle>
              <SheetDescription>{approval.description}</SheetDescription>
            </SheetHeader>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info icon={Film} label="Project" value={`${approval.project?.code ?? ""} — ${approval.project?.name ?? "—"}`} />
                <Info icon={MapPin} label="Performer" value={approval.performer?.name ?? "—"} />
                <Info icon={Globe} label="Usage type" value={USAGE_TYPE_LABELS[approval.usageType]} />
                <Info icon={MapPin} label="Territory" value={approval.territory ?? "—"} />
                <Info icon={Calendar} label="Period" value={`${formatDate(approval.usagePeriodStart)} → ${formatDate(approval.usagePeriodEnd)}`} />
                <Info icon={Clock} label="Due date" value={formatDate(approval.dueDate)} />
              </div>

              {approval.media && (
                <div className="rounded-lg border p-3 text-sm">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Media / channels</p>
                  <p className="mt-1">{approval.media}</p>
                </div>
              )}
              {approval.conditions && (
                <div className="rounded-lg border p-3 text-sm">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Conditions</p>
                  <p className="mt-1">{approval.conditions}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border p-3">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Requester</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Avatar className="h-6 w-6"><AvatarImage src={approval.requester?.avatar ?? undefined} /><AvatarFallback className="text-[9px]">{approval.requester?.name?.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                    <span className="font-medium">{approval.requester?.name ?? "—"}</span>
                  </div>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Reviewer</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Avatar className="h-6 w-6"><AvatarImage src={approval.reviewer?.avatar ?? undefined} /><AvatarFallback className="text-[9px]">{approval.reviewer?.name?.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                    <span className="font-medium">{approval.reviewer?.name ?? "Unassigned"}</span>
                  </div>
                </div>
              </div>

              {approval.reviewerNotes && approval.status !== "PENDING" && (
                <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Reviewer notes</p>
                  <p className="mt-1">{approval.reviewerNotes}</p>
                </div>
              )}

              {canDecideThis && (
                <div className="rounded-lg border-2 border-primary/30 bg-primary/5 p-3">
                  <p className="mb-2 text-sm font-semibold">Submit your decision</p>
                  <Textarea value={decisionNotes} onChange={(e) => setDecisionNotes(e.target.value)} placeholder="Add notes for the requester (optional)…" rows={2} className="mb-2 bg-background" />
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={deciding} onClick={() => { setDeciding(true); decide.mutate({ decision: "APPROVED", notes: decisionNotes }, { onSettled: () => setDeciding(false) }); }}>
                      <CheckCircle2 className="mr-1.5 h-4 w-4" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" disabled={deciding} onClick={() => { setDeciding(true); decide.mutate({ decision: "REVISION_REQUESTED", notes: decisionNotes }, { onSettled: () => setDeciding(false) }); }}>
                      <RefreshCw className="mr-1.5 h-4 w-4" /> Request revision
                    </Button>
                    <Button size="sm" variant="destructive" disabled={deciding} onClick={() => { setDeciding(true); decide.mutate({ decision: "REJECTED", notes: decisionNotes }, { onSettled: () => setDeciding(false) }); }}>
                      <XCircle className="mr-1.5 h-4 w-4" /> Reject
                    </Button>
                  </div>
                </div>
              )}

              {/* Comments / discussion thread */}
              <CommentsThread entityType="approval" entityId={approval.id} />
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Film; label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground"><Icon className="h-3 w-3" />{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}
