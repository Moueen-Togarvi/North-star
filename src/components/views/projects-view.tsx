"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import type { Project, Scene } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  FolderKanban,
  Plus,
  Search,
  Loader2,
  Calendar,
  User as UserIcon,
  Layers,
  Images,
  FileCheck2,
  Pencil,
  Trash2,
  Film,
  Clapperboard,
} from "lucide-react";
import { PageHeader, EmptyState, formatDate, daysUntil } from "@/components/shared";
import { ProjectStatusBadge, ItemStatusBadge } from "@/components/status-badges";
import { PROJECT_STATUS_META, ITEM_STATUSES, type ProjectStatus, type ItemStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { hasPermission } from "@/lib/constants";
import { toast } from "sonner";
import type { ViewId } from "@/lib/nav";

const COVER_COLORS: Record<string, string> = {
  violet: "from-violet-500 to-purple-600",
  emerald: "from-emerald-500 to-teal-600",
  amber: "from-amber-500 to-orange-600",
  rose: "from-rose-500 to-pink-600",
  sky: "from-sky-500 to-cyan-600",
  slate: "from-slate-500 to-slate-700",
};

export function ProjectsView({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { user } = useAuth();
  const canCreate = user ? hasPermission(user.role, "projects:create") : false;
  const canEdit = user ? hasPermission(user.role, "projects:edit") : false;
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: projects, isLoading } = useQuery({
    queryKey: ["projects", q, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      return api.get<Project[]>(`/api/projects?${params.toString()}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Manage productions, scenes, shots and deliverables."
        icon={FolderKanban}
        actions={
          canCreate && (
            <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
          )
        }
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search projects by name or code…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !projects || projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          illustration="folder"
          title="No projects yet"
          description={canCreate ? "Create your first production to get started." : "Ask an admin to create a project."}
          action={canCreate && <CreateProjectDialog />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} canEdit={canEdit} onOpen={() => setSelectedId(p.id)} onNavigate={onNavigate} />
          ))}
        </div>
      )}

      <ProjectDetailSheet
        projectId={selectedId}
        onClose={() => setSelectedId(null)}
        canEdit={canEdit}
        onNavigate={onNavigate}
      />
    </div>
  );
}

function ProjectCard({
  project,
  canEdit,
  onOpen,
  onNavigate,
}: {
  project: Project;
  canEdit: boolean;
  onOpen: () => void;
  onNavigate: (v: ViewId) => void;
}) {
  const due = daysUntil(project.dueDate);
  const totalItems = project._count?.items ?? 0;
  const cover = COVER_COLORS[project.coverColor] ?? COVER_COLORS.violet;

  return (
    <Card className="group overflow-hidden transition-all hover:shadow-md">
      <button onClick={onOpen} className="block w-full text-left">
        <div className={cn("relative h-20 bg-gradient-to-br", cover)}>
          <div className="absolute inset-0 bg-grid opacity-20" />
          <div className="absolute left-4 top-3 flex items-center gap-2">
            <Badge variant="secondary" className="bg-white/90 text-foreground">{project.code}</Badge>
          </div>
          <div className="absolute right-3 top-3">
            <ProjectStatusBadge status={project.status} />
          </div>
          <div className="absolute -bottom-4 left-4 flex h-10 w-10 items-center justify-center rounded-xl bg-background shadow-md ring-1 ring-border">
            <Clapperboard className="h-5 w-5 text-primary" />
          </div>
        </div>
      </button>
      <CardContent className="pt-6">
        <button onClick={onOpen} className="block w-full text-left">
          <h3 className="font-semibold leading-tight group-hover:text-primary">{project.name}</h3>
          {project.description && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
          )}
        </button>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {project.owner && (
            <span className="inline-flex items-center gap-1.5">
              <Avatar className="h-5 w-5">
                <AvatarImage src={project.owner.avatar ?? undefined} />
                <AvatarFallback className="text-[9px]">{project.owner.name.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              {project.owner.name}
            </span>
          )}
          {project.dueDate && (
            <span className={cn("inline-flex items-center gap-1", due.tone === "overdue" && "text-rose-600", due.tone === "soon" && "text-amber-600")}>
              <Calendar className="h-3 w-3" /> {due.label}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center gap-4 border-t pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Layers className="h-3.5 w-3.5" /> {project._count?.items ?? 0} items
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Images className="h-3.5 w-3.5" /> {project._count?.assets ?? 0} assets
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <FileCheck2 className="h-3.5 w-3.5" /> {project._count?.approvals ?? 0} approvals
          </span>
        </div>

        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={onOpen}>
            <FolderKanban className="mr-1.5 h-3.5 w-3.5" /> Open
          </Button>
          <Button variant="outline" size="sm" onClick={() => onNavigate("workflow")}>
            <Film className="mr-1.5 h-3.5 w-3.5" /> Board
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function CreateProjectDialog({ open, onOpenChange }: { open?: boolean; onOpenChange?: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("PLANNING");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tags, setTags] = useState("");
  const [coverColor, setCoverColor] = useState("violet");
  const [saving, setSaving] = useState(false);
  const [internalOpen, setInternalOpen] = useState(open ?? false);

  useEffect(() => {
    if (open !== undefined) setInternalOpen(open);
  }, [open]);

  async function handleSave() {
    if (!name.trim() || !code.trim()) {
      toast.error("Name and code are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/projects", {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim() || undefined,
        status,
        startDate: startDate || undefined,
        dueDate: dueDate || undefined,
        tags: tags.trim() || undefined,
        coverColor,
      });
      toast.success("Project created");
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setName(""); setCode(""); setDescription(""); setTags(""); setStartDate(""); setDueDate("");
      setInternalOpen(false);
      onOpenChange?.(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to create project");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={internalOpen} onOpenChange={(v) => { setInternalOpen(v); onOpenChange?.(v); }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New Project
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>Set up a new production workspace.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Project name</Label>
              <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Aurora — Brand Film" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-code">Code</Label>
              <Input id="p-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="AUR-2025" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-desc">Description</Label>
            <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief overview of the production…" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Cover color</Label>
              <Select value={coverColor} onValueChange={setCoverColor}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(COVER_COLORS).map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-start">Start date</Label>
              <Input id="p-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-due">Due date</Label>
              <Input id="p-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-tags">Tags (comma separated)</Label>
            <Input id="p-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="brand-film, hero, launch" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setInternalOpen(false); onOpenChange?.(false); }}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProjectDetailSheet({
  projectId,
  onClose,
  canEdit,
  onNavigate,
}: {
  projectId: string | null;
  onClose: () => void;
  canEdit: boolean;
  onNavigate: (v: ViewId) => void;
}) {
  const qc = useQueryClient();
  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => api.get<Project & { scenes: (Scene & { shots: { id: string; name: string; code: string; duration: string | null }[] }[])[] }>(`/api/projects/${projectId}`),
    enabled: !!projectId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.del(`/api/projects/${id}`),
    onSuccess: () => {
      toast.success("Project deleted");
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      onClose();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to delete"),
  });

  return (
    <Sheet open={!!projectId} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto scrollbar-thin sm:max-w-2xl">
        {project ? (
          <>
            <SheetHeader>
              <div className={cn("mb-2 -mx-6 -mt-6 h-20 bg-gradient-to-br px-6", COVER_COLORS[project.coverColor] ?? COVER_COLORS.violet)}>
                <div className="flex h-full items-center justify-between">
                  <Badge variant="secondary" className="bg-white/90 text-foreground">{project.code}</Badge>
                  <ProjectStatusBadge status={project.status} />
                </div>
              </div>
              <SheetTitle className="text-xl">{project.name}</SheetTitle>
              <SheetDescription>{project.description}</SheetDescription>
            </SheetHeader>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border p-2.5">
                <p className="text-lg font-semibold">{project._count?.items ?? 0}</p>
                <p className="text-xs text-muted-foreground">Items</p>
              </div>
              <div className="rounded-lg border p-2.5">
                <p className="text-lg font-semibold">{project._count?.assets ?? 0}</p>
                <p className="text-xs text-muted-foreground">Assets</p>
              </div>
              <div className="rounded-lg border p-2.5">
                <p className="text-lg font-semibold">{project._count?.approvals ?? 0}</p>
                <p className="text-xs text-muted-foreground">Approvals</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Owner:</span>
                <span className="font-medium">{project.owner?.name ?? "—"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Due:</span>
                <span className="font-medium">{formatDate(project.dueDate)}</span>
              </div>
            </div>

            {project.tags && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.tags.split(",").map((t) => (
                  <Badge key={t} variant="secondary" className="text-xs">{t.trim()}</Badge>
                ))}
              </div>
            )}

            <Tabs defaultValue="scenes" className="mt-5">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="scenes">Scenes & Shots</TabsTrigger>
                <TabsTrigger value="actions">Actions</TabsTrigger>
              </TabsList>
              <TabsContent value="scenes" className="space-y-3">
                {project.scenes.length === 0 ? (
                  <EmptyState icon={Film} illustration="kanban" title="No scenes yet" description="Scenes and shots appear here once created in the workflow board." />
                ) : (
                  project.scenes.map((scene) => (
                    <div key={scene.id} className="rounded-lg border">
                      <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
                        <Badge variant="outline" className="font-mono text-xs">{scene.code}</Badge>
                        <span className="text-sm font-medium">{scene.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{scene.shots?.length ?? 0} shots · {scene._count?.items ?? 0} items</span>
                      </div>
                      {!!scene.shots?.length && (
                        <ul className="divide-y">
                          {scene.shots?.map((shot) => (
                            <li key={shot.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                              <span className="font-mono text-xs text-muted-foreground">{shot.code}</span>
                              <span>{shot.name}</span>
                              {shot.duration && <Badge variant="outline" className="ml-auto text-xs">{shot.duration}</Badge>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))
                )}
                <Button variant="outline" size="sm" className="w-full" onClick={() => onNavigate("workflow")}>
                  <Film className="mr-2 h-4 w-4" /> Open workflow board
                </Button>
              </TabsContent>
              <TabsContent value="actions" className="space-y-2">
                {canEdit && (
                  <EditProjectDialog project={project} trigger={
                    <Button variant="outline" className="w-full justify-start">
                      <Pencil className="mr-2 h-4 w-4" /> Edit project details
                    </Button>
                  } />
                )}
                <Button variant="outline" className="w-full justify-start" onClick={() => onNavigate("workflow")}>
                  <Layers className="mr-2 h-4 w-4" /> Manage workflow items
                </Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => onNavigate("assets")}>
                  <Images className="mr-2 h-4 w-4" /> View media assets
                </Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => onNavigate("approvals")}>
                  <FileCheck2 className="mr-2 h-4 w-4" /> Approval requests
                </Button>
                {canEdit && (
                  <Button
                    variant="outline"
                    className="w-full justify-start text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm(`Delete project "${project.name}"? This cannot be undone.`)) {
                        deleteMutation.mutate(project.id);
                      }
                    }}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Delete project
                  </Button>
                )}
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function EditProjectDialog({
  project,
  trigger,
}: {
  project: Project;
  trigger: React.ReactNode;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: project.name,
    code: project.code,
    description: project.description ?? "",
    status: project.status,
    startDate: project.startDate ? project.startDate.split("T")[0] : "",
    dueDate: project.dueDate ? project.dueDate.split("T")[0] : "",
    tags: project.tags ?? "",
    coverColor: project.coverColor,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        name: project.name,
        code: project.code,
        description: project.description ?? "",
        status: project.status,
        startDate: project.startDate ? project.startDate.split("T")[0] : "",
        dueDate: project.dueDate ? project.dueDate.split("T")[0] : "",
        tags: project.tags ?? "",
        coverColor: project.coverColor,
      });
    }
  }, [open, project]);

  async function handleSave() {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Name and code are required");
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/api/projects/${project.id}`, {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
        status: form.status,
        startDate: form.startDate || null,
        dueDate: form.dueDate || null,
        tags: form.tags.trim() || null,
        coverColor: form.coverColor,
      });
      toast.success("Project updated");
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project", project.id] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to update project");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit project</DialogTitle>
          <DialogDescription>Update production details.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ep-name">Project name</Label>
              <Input id="ep-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-code">Code</Label>
              <Input id="ep-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ep-desc">Description</Label>
            <Textarea id="ep-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as ProjectStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Cover color</Label>
              <Select value={form.coverColor} onValueChange={(v) => setForm({ ...form, coverColor: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(COVER_COLORS).map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ep-start">Start date</Label>
              <Input id="ep-start" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-due">Due date</Label>
              <Input id="ep-due" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ep-tags">Tags (comma separated)</Label>
            <Input id="ep-tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
