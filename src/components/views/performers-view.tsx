"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import type { Performer } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Users, Plus, Loader2, Search, Mail, Phone, MapPin, FileCheck2, ScrollText, Layers, Trash2 } from "lucide-react";
import { PageHeader, EmptyState, formatDate } from "@/components/shared";
import { PerformerStatusBadge } from "@/components/status-badges";
import { PERFORMER_TYPE_LABELS, PERFORMER_STATUS_META, type PerformerType } from "@/lib/constants";
import { useAuth } from "@/hooks/use-auth";
import { hasPermission } from "@/lib/constants";
import { toast } from "sonner";

export function PerformersView() {
  const { user } = useAuth();
  const canManage = user ? hasPermission(user.role, "performers:manage") : false;
  const [q, setQ] = useState("");
  const [type, setType] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: performers, isLoading } = useQuery({
    queryKey: ["performers", q, type],
    queryFn: () => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (type !== "ALL") params.set("type", type);
      return api.get<Performer[]>(`/api/performers?${params.toString()}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performers & Contributors"
        description="Talent profiles, representatives and approval status."
        icon={Users}
        actions={canManage && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Performer</Button>}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search performers…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="All types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All types</SelectItem>
            {Object.entries(PERFORMER_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !performers || performers.length === 0 ? (
        <EmptyState icon={Users} illustration="users" title="No performers yet" description={canManage ? "Add your first performer or contributor." : "No performers found."} action={canManage && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Performer</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {performers.map((p) => (
            <Card key={p.id} className="cursor-pointer transition-all hover:shadow-md" onClick={() => setSelectedId(p.id)}>
              <CardContent className="flex items-start gap-3 p-4">
                <Avatar className="h-14 w-14 shrink-0">
                  <AvatarImage src={p.avatarUrl ?? undefined} alt={p.name} />
                  <AvatarFallback className="bg-primary/10 text-primary">{p.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-semibold">{p.name}</h3>
                    <PerformerStatusBadge status={p.status} />
                  </div>
                  <p className="text-sm text-muted-foreground">{PERFORMER_TYPE_LABELS[p.type]}</p>
                  {p.representative && <p className="mt-1 truncate text-xs text-muted-foreground">Rep: {p.representative}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Layers className="h-3 w-3" /> {p._count?.items ?? 0} items</span>
                    <span className="inline-flex items-center gap-1"><FileCheck2 className="h-3 w-3" /> {p._count?.approvals ?? 0} approvals</span>
                    <span className="inline-flex items-center gap-1"><ScrollText className="h-3 w-3" /> {p._count?.rights ?? 0} rights</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreatePerformerDialog open={createOpen} onOpenChange={setCreateOpen} />
      <PerformerDetailSheet performerId={selectedId} onClose={() => setSelectedId(null)} canManage={canManage} />
    </div>
  );
}

function CreatePerformerDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: "", type: "ACTOR" as PerformerType, email: "", phone: "", representative: "", representativeEmail: "",
    status: "PENDING", bio: "", location: "", tags: "",
  });
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!form.name.trim()) { toast.error("Name is required"); return; }
    setSaving(true);
    try {
      await api.post("/api/performers", {
        ...form,
        email: form.email || undefined,
        phone: form.phone || undefined,
        representative: form.representative || undefined,
        representativeEmail: form.representativeEmail || undefined,
        bio: form.bio || undefined,
        location: form.location || undefined,
        tags: form.tags || undefined,
      });
      toast.success("Performer added");
      qc.invalidateQueries({ queryKey: ["performers"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setForm({ name: "", type: "ACTOR", email: "", phone: "", representative: "", representativeEmail: "", status: "PENDING", bio: "", location: "", tags: "" });
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to add performer");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add performer / contributor</DialogTitle>
          <DialogDescription>Create a talent profile with optional representative contact.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pf-name">Name</Label>
              <Input id="pf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Aria Nakamura" />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as PerformerType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PERFORMER_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="aria@talent.co" />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1-555-0142" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Representative</Label>
              <Input value={form.representative} onChange={(e) => setForm({ ...form, representative: e.target.value })} placeholder="Sasha Kim" />
            </div>
            <div className="space-y-1.5">
              <Label>Rep. email</Label>
              <Input type="email" value={form.representativeEmail} onChange={(e) => setForm({ ...form, representativeEmail: e.target.value })} placeholder="sasha@talent.co" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PERFORMER_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Los Angeles, CA" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-bio">Bio</Label>
            <Textarea id="pf-bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={2} placeholder="Short biography or notes…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-tags">Tags (comma separated)</Label>
            <Input id="pf-tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="principal, tier-a" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PerformerDetailSheet({ performerId, onClose, canManage }: { performerId: string | null; onClose: () => void; canManage: boolean }) {
  const qc = useQueryClient();
  const { data: performer } = useQuery({
    queryKey: ["performer", performerId],
    queryFn: () => api.get<Performer & { rights: { id: string; status: string; usageType: string; territory: string | null }[]; items: { item: { id: string; name: string; status: string; project: { id: string; name: string; code: string } } }[]; approvals: { id: string; title: string; status: string; project: { name: string; code: string } | null }[] }>(`/api/performers/${performerId}`),
    enabled: !!performerId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.del(`/api/performers/${id}`),
    onSuccess: () => {
      toast.success("Performer deleted");
      qc.invalidateQueries({ queryKey: ["performers"] });
      onClose();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to delete"),
  });

  return (
    <Sheet open={!!performerId} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto scrollbar-thin sm:max-w-xl">
        {performer ? (
          <>
            <SheetHeader>
              <div className="flex items-start gap-3">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={performer.avatarUrl ?? undefined} alt={performer.name} />
                  <AvatarFallback className="bg-primary/10 text-primary text-lg">{performer.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <SheetTitle className="text-xl">{performer.name}</SheetTitle>
                  <SheetDescription>{PERFORMER_TYPE_LABELS[performer.type]}</SheetDescription>
                  <div className="mt-1.5"><PerformerStatusBadge status={performer.status} /></div>
                </div>
              </div>
            </SheetHeader>

            {performer.bio && <p className="mt-3 text-sm text-muted-foreground">{performer.bio}</p>}

            <div className="mt-4 grid grid-cols-1 gap-2 text-sm">
              {performer.email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /><span>{performer.email}</span></div>}
              {performer.phone && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /><span>{performer.phone}</span></div>}
              {performer.location && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /><span>{performer.location}</span></div>}
            </div>

            {performer.representative && (
              <div className="mt-3 rounded-lg border bg-muted/30 p-3 text-sm">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Representative</p>
                <p className="mt-1 font-medium">{performer.representative}</p>
                {performer.representativeEmail && <p className="text-muted-foreground">{performer.representativeEmail}</p>}
              </div>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border p-2.5"><p className="text-lg font-semibold">{performer._count?.items ?? 0}</p><p className="text-xs text-muted-foreground">Items</p></div>
              <div className="rounded-lg border p-2.5"><p className="text-lg font-semibold">{performer._count?.approvals ?? 0}</p><p className="text-xs text-muted-foreground">Approvals</p></div>
              <div className="rounded-lg border p-2.5"><p className="text-lg font-semibold">{performer._count?.rights ?? 0}</p><p className="text-xs text-muted-foreground">Rights</p></div>
            </div>

            {performer.rights.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">Rights records</p>
                <ul className="space-y-1.5">
                  {performer.rights.map((r) => (
                    <li key={r.id} className="flex items-center gap-2 rounded border px-2.5 py-1.5 text-sm">
                      <ScrollText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium">{r.usageType.replace("_", " ")}</span>
                      <span className="truncate text-muted-foreground">{r.territory ?? "—"}</span>
                      <Badge variant="outline" className="ml-auto text-[10px]">{r.status}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {performer.items.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">Assigned items</p>
                <ul className="space-y-1.5">
                  {performer.items.map((pi) => (
                    <li key={pi.item.id} className="flex items-center gap-2 rounded border px-2.5 py-1.5 text-sm">
                      <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="truncate font-medium">{pi.item.name}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{pi.item.project.code}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {canManage && (
              <div className="mt-6 border-t pt-4">
                <Button variant="outline" className="w-full text-destructive hover:text-destructive" onClick={() => { if (confirm(`Delete performer "${performer.name}"?`)) deleteMutation.mutate(performer.id); }}>
                  <Trash2 className="mr-2 h-4 w-4" /> Delete performer
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        )}
      </SheetContent>
    </Sheet>
  );
}
