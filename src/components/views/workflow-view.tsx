"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import type { Item, Project } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  KanbanSquare,
  Plus,
  Loader2,
  FileCheck2,
  Layers,
  Search,
  LayoutList,
  Trash2,
  ArrowRightCircle,
  UserCog,
  Flag,
} from "lucide-react";
import { PageHeader, EmptyState, formatDate } from "@/components/shared";
import { ItemStatusBadge, PriorityBadge } from "@/components/status-badges";
import { ITEM_STATUSES, ITEM_STATUS_META, PRIORITY_META, type ItemStatus, type ItemType } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { hasPermission } from "@/lib/constants";
import { useSelection } from "@/hooks/use-selection";
import { BulkActionBar } from "@/components/bulk-action-bar";
import { toast } from "sonner";
import { KanbanBoard } from "@/components/kanban-board";

export function WorkflowView() {
  const { user } = useAuth();
  const canManage = user ? hasPermission(user.role, "workflow:manage") : false;
  const qc = useQueryClient();
  const [projectId, setProjectId] = useState<string>("");
  const [q, setQ] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState<ItemStatus>("BACKLOG");
  const [detailItem, setDetailItem] = useState<Item | null>(null);
  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const selection = useSelection<string>();

  const { data: projects } = useQuery({
    queryKey: ["projects", "", "ALL"],
    queryFn: () => api.get<Project[]>("/api/projects"),
  });

  // Derive effective project id: explicit selection, else first project.
  const effectiveProjectId = projectId || (projects && projects.length ? projects[0].id : "");

  const { data: items, isLoading } = useQuery({
    queryKey: ["items", effectiveProjectId, q],
    queryFn: () => {
      const params = new URLSearchParams();
      if (effectiveProjectId) params.set("projectId", effectiveProjectId);
      if (q) params.set("q", q);
      return api.get<Item[]>(`/api/items?${params.toString()}`);
    },
    enabled: !!effectiveProjectId,
  });

  const { data: team } = useQuery({
    queryKey: ["team"],
    queryFn: () => api.get<{ id: string; name: string; avatar: string | null }[]>("/api/team"),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ItemStatus }) =>
      api.patch(`/api/items/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to update"),
  });

  const bulkAction = useMutation({
    mutationFn: ({ ids, action, status, assigneeId, priority }: { ids: string[]; action: "status" | "delete" | "assign" | "priority"; status?: ItemStatus; assigneeId?: string | null; priority?: string }) =>
      api.post<{ updated?: number; deleted?: number }>("/api/items/bulk", { ids, action, status, assigneeId, priority }),
    onSuccess: (res: { updated?: number; deleted?: number }) => {
      const count = res.updated ?? res.deleted ?? 0;
      toast.success(`${count} item${count === 1 ? "" : "s"} updated`);
      qc.invalidateQueries({ queryKey: ["items"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      selection.exitSelectionMode();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Bulk action failed"),
  });

  const reorderMutation = useMutation({
    mutationFn: (reorderItems: { id: string; sortOrder: number }[]) =>
      api.post("/api/items/reorder", { items: reorderItems }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to reorder"),
  });

  const allVisibleIds = (items ?? []).map((i) => i.id);
  const allSelected = selection.selectedCount > 0 && allVisibleIds.every((id) => selection.isSelected(id));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workflow Board"
        description="Track scenes, shots and deliverables across statuses."
        icon={KanbanSquare}
        actions={
          <div className="flex items-center gap-2">
            {canManage && effectiveProjectId && (
              <Button onClick={() => { setCreateStatus("BACKLOG"); setCreateOpen(true); }}>
                <Plus className="mr-2 h-4 w-4" /> New Item
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={effectiveProjectId} onValueChange={setProjectId}>
          <SelectTrigger className="w-full sm:w-72">
            <SelectValue placeholder="Select project…" />
          </SelectTrigger>
          <SelectContent>
            {projects?.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.code} — {p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search items…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        {/* Board / List view toggle */}
        <div className="flex items-center rounded-lg border bg-card p-0.5">
          <Button
            variant={viewMode === "board" ? "default" : "ghost"}
            size="sm"
            className="h-7 gap-1.5"
            onClick={() => { setViewMode("board"); selection.exitSelectionMode(); }}
          >
            <KanbanSquare className="h-3.5 w-3.5" /> Board
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "ghost"}
            size="sm"
            className="h-7 gap-1.5"
            onClick={() => setViewMode("list")}
          >
            <LayoutList className="h-3.5 w-3.5" /> List
          </Button>
        </div>
      </div>

      {!effectiveProjectId ? (
        <EmptyState icon={KanbanSquare} illustration="kanban" title="Select a project" description="Choose a project to view its workflow board." />
      ) : isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : viewMode === "board" ? (
        <KanbanBoard
          items={items ?? []}
          canManage={canManage}
          onStatusChange={(id, status) => updateStatus.mutate({ id, status })}
          onReorder={(reorderItems) => reorderMutation.mutate(reorderItems)}
          onOpen={(item) => setDetailItem(item)}
          onAddInColumn={(status) => { setCreateStatus(status); setCreateOpen(true); }}
        />
      ) : (
        <ItemListView
          items={items ?? []}
          canManage={canManage}
          selection={selection}
          allSelected={allSelected}
          onSelectAll={() => allSelected ? selection.clearAll() : selection.selectAll(allVisibleIds)}
          onOpen={(item) => setDetailItem(item)}
        />
      )}

      <CreateItemDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        projectId={effectiveProjectId}
        projects={projects ?? []}
        defaultStatus={createStatus}
      />

      <ItemDetailDialog item={detailItem} onClose={() => setDetailItem(null)} canManage={canManage} />

      {/* Bulk action bar for list view */}
      {viewMode === "list" && canManage && (
        <BulkActionBar selectedCount={selection.selectedCount} onCancel={selection.exitSelectionMode}>
          {/* Bulk status change dropdown */}
          <Select onValueChange={(v) => {
            if (confirm(`Change status of ${selection.selectedCount} item${selection.selectedCount === 1 ? "" : "s"} to "${ITEM_STATUS_META[v as ItemStatus].label}"?`)) {
              bulkAction.mutate({ ids: selection.selectedIds, action: "status", status: v as ItemStatus });
            }
          }}>
            <SelectTrigger className="h-8 w-auto gap-1.5 text-xs" size="sm">
              <ArrowRightCircle className="h-3.5 w-3.5" />
              <SelectValue placeholder="Set status…" />
            </SelectTrigger>
            <SelectContent>
              {ITEM_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{ITEM_STATUS_META[s].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* Bulk assign dropdown */}
          <Select onValueChange={(v) => {
            const assigneeId = v === "__none__" ? null : v;
            const assigneeName = team?.find((t) => t.id === v)?.name ?? "Unassigned";
            if (confirm(`Assign ${selection.selectedCount} item${selection.selectedCount === 1 ? "" : "s"} to "${assigneeName}"?`)) {
              bulkAction.mutate({ ids: selection.selectedIds, action: "assign", assigneeId });
            }
          }}>
            <SelectTrigger className="h-8 w-auto gap-1.5 text-xs" size="sm">
              <UserCog className="h-3.5 w-3.5" />
              <SelectValue placeholder="Assign to…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">Unassigned</SelectItem>
              {team?.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* Bulk priority dropdown */}
          <Select onValueChange={(v) => {
            if (confirm(`Set priority of ${selection.selectedCount} item${selection.selectedCount === 1 ? "" : "s"} to "${v}"?`)) {
              bulkAction.mutate({ ids: selection.selectedIds, action: "priority", priority: v });
            }
          }}>
            <SelectTrigger className="h-8 w-auto gap-1.5 text-xs" size="sm">
              <Flag className="h-3.5 w-3.5" />
              <SelectValue placeholder="Set priority…" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PRIORITY_META).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="destructive"
            size="sm"
            className="h-8"
            onClick={() => {
              if (confirm(`Delete ${selection.selectedCount} item${selection.selectedCount === 1 ? "" : "s"}?`)) {
                bulkAction.mutate({ ids: selection.selectedIds, action: "delete" });
              }
            }}
            disabled={bulkAction.isPending}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
          </Button>
        </BulkActionBar>
      )}
    </div>
  );
}

function ItemListView({
  items,
  canManage,
  selection,
  allSelected,
  onSelectAll,
  onOpen,
}: {
  items: Item[];
  canManage: boolean;
  selection: ReturnType<typeof useSelection<string>>;
  allSelected: boolean;
  onSelectAll: () => void;
  onOpen: (item: Item) => void;
}) {
  if (items.length === 0) {
    return <EmptyState icon={LayoutList} illustration="kanban" title="No items" description="No workflow items match your filters." />;
  }

  return (
    <div className="rounded-lg border">
      <ScrollArea className="max-h-[65vh]">
        <Table>
          <TableHeader>
            <TableRow>
              {canManage && (
                <TableHead className="w-10 pl-3">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={onSelectAll}
                    aria-label="Select all"
                  />
                </TableHead>
              )}
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Scene</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden sm:table-cell">Priority</TableHead>
              <TableHead className="hidden lg:table-cell">Assignee</TableHead>
              <TableHead className="hidden lg:table-cell">Due</TableHead>
              <TableHead className="hidden xl:table-cell text-right">Assets</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const selected = selection.isSelected(item.id);
              return (
                <TableRow
                  key={item.id}
                  className={cn(
                    "cursor-pointer",
                    selected && "bg-primary/5 ring-1 ring-inset ring-primary/20"
                  )}
                  onClick={() => onOpen(item)}
                >
                  {canManage && (
                    <TableCell className="pl-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selected}
                        onCheckedChange={() => selection.toggle(item.id)}
                        aria-label={`Select ${item.name}`}
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase">{item.type}</Badge>
                      <span className="truncate">{item.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {item.scene ? `${item.scene.code}${item.shot ? ` · ${item.shot.code}` : ""}` : "—"}
                  </TableCell>
                  <TableCell><ItemStatusBadge status={item.status} /></TableCell>
                  <TableCell className="hidden sm:table-cell"><PriorityBadge priority={item.priority} /></TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                    {item.assignee ? (
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5">
                          <AvatarImage src={item.assignee.avatar ?? undefined} />
                          <AvatarFallback className="text-[8px]">{item.assignee.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <span className="truncate">{item.assignee.name}</span>
                      </div>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{formatDate(item.dueDate)}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground xl:table-cell text-right">{item._count?.assets ?? 0}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}

function CreateItemDialog({
  open,
  onOpenChange,
  projectId,
  projects,
  defaultStatus,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  projects: Project[];
  defaultStatus: ItemStatus;
}) {
  const qc = useQueryClient();
  const [selProject, setSelProject] = useState(projectId);
  const [name, setName] = useState("");
  const [type, setType] = useState<ItemType>("SHOT");
  const [status, setStatus] = useState<ItemStatus>(defaultStatus);
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: team } = useQuery({
    queryKey: ["team"],
    queryFn: () => api.get<{ id: string; name: string; avatar: string | null }[]>("/api/team"),
  });

  useEffect(() => {
    setSelProject(projectId);
    setStatus(defaultStatus);
  }, [projectId, defaultStatus]);

  async function handleSave() {
    if (!selProject || !name.trim()) {
      toast.error("Project and name are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/items", {
        projectId: selProject,
        name: name.trim(),
        type,
        status,
        description: description.trim() || undefined,
        priority,
        dueDate: dueDate || undefined,
        assigneeId: assigneeId || undefined,
      });
      toast.success("Item created");
      qc.invalidateQueries({ queryKey: ["items"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setName(""); setDescription(""); setDueDate("");
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to create item");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New workflow item</DialogTitle>
          <DialogDescription>Add a shot, scene or deliverable to the board.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="space-y-1.5">
            <Label>Project</Label>
            <Select value={selProject} onValueChange={setSelProject}>
              <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.code} — {p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i-name">Name</Label>
            <Input id="i-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="S2.1 — Product hero shot" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ItemType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SHOT">Shot</SelectItem>
                  <SelectItem value="SCENE">Scene</SelectItem>
                  <SelectItem value="ASSET_REFERENCE">Asset Reference</SelectItem>
                  <SelectItem value="DELIVERABLE">Deliverable</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as ItemStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ITEM_STATUSES.map((s) => <SelectItem key={s} value={s}>{ITEM_STATUS_META[s].label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PRIORITY_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Select value={assigneeId} onValueChange={setAssigneeId}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  {team?.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i-due">Due date</Label>
            <Input id="i-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i-desc">Description</Label>
            <Textarea id="i-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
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

function ItemDetailDialog({ item, onClose, canManage }: { item: Item | null; onClose: () => void; canManage: boolean }) {
  const qc = useQueryClient();

  const { data: detail } = useQuery({
    queryKey: ["item", item?.id],
    queryFn: () => api.get<Item & { assets: { id: string; name: string; type: string; url: string; thumbnailUrl: string | null }[]; approvals: { id: string; title: string; status: string; performer: { name: string } | null }[]; performers: { performer: { id: string; name: string; type: string; avatarUrl: string | null } }[] }>(`/api/items/${item?.id}`),
    enabled: !!item,
  });

  const update = useMutation({
    mutationFn: (patch: Record<string, unknown>) => api.patch(`/api/items/${item?.id}`, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"] });
      qc.invalidateQueries({ queryKey: ["item", item?.id] });
    },
  });

  if (!item) return null;

  return (
    <Dialog open={!!item} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="uppercase text-[10px]">{item.type}</Badge>
            <PriorityBadge priority={item.priority} />
          </div>
          <DialogTitle className="text-lg">{item.name}</DialogTitle>
          <DialogDescription>{item.description ?? "No description."}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <Label className="text-xs text-muted-foreground">Scene</Label>
              <p className="font-medium">{item.scene ? `${item.scene.code} — ${item.scene.name}` : "—"}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Due date</Label>
              <p className="font-medium">{formatDate(item.dueDate)}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Assignee</Label>
              <p className="font-medium">{item.assignee?.name ?? "Unassigned"}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Status</Label>
              <div className="pt-0.5">
                {canManage ? (
                  <Select value={detail?.status ?? item.status} onValueChange={(v) => update.mutate({ status: v })}>
                    <SelectTrigger className="h-7 w-40 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ITEM_STATUSES.map((s) => <SelectItem key={s} value={s}>{ITEM_STATUS_META[s].label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : (
                  <ItemStatusBadge status={item.status} />
                )}
              </div>
            </div>
          </div>

          {detail?.performers && detail.performers.length > 0 && (
            <div>
              <Label className="text-xs text-muted-foreground">Linked performers</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                {detail.performers.map((p) => (
                  <Badge key={p.performer.id} variant="secondary" className="gap-1.5">
                    <Avatar className="h-4 w-4"><AvatarImage src={p.performer.avatarUrl ?? undefined} /><AvatarFallback className="text-[8px]">{p.performer.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                    {p.performer.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {detail?.assets && detail.assets.length > 0 && (
            <div>
              <Label className="text-xs text-muted-foreground">Attached assets ({detail.assets.length})</Label>
              <ul className="mt-1 space-y-1">
                {detail.assets.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex items-center gap-2 rounded border px-2 py-1 text-sm">
                    <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="truncate">{a.name}</span>
                    <Badge variant="outline" className="ml-auto text-[10px]">{a.type}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {detail?.approvals && detail.approvals.length > 0 && (
            <div>
              <Label className="text-xs text-muted-foreground">Approval requests</Label>
              <ul className="mt-1 space-y-1">
                {detail.approvals.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 rounded border px-2 py-1 text-sm">
                    <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="truncate">{a.title}</span>
                    <Badge variant="outline" className="ml-auto text-[10px]">{a.status}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
