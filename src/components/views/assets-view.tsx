"use client";

import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import type { Asset, Project } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
  Images,
  Upload,
  Loader2,
  Search,
  FileText,
  File,
  Video,
  AudioLines,
  Download,
  Trash2,
  Paperclip,
  X,
  CheckSquare,
  Tags,
} from "lucide-react";
import { PageHeader, EmptyState, formatBytes, formatDate, timeAgo } from "@/components/shared";
import { ASSET_TYPE_META, type AssetType } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { hasPermission } from "@/lib/constants";
import { useSelection } from "@/hooks/use-selection";
import { BulkActionBar, SelectModeButton } from "@/components/bulk-action-bar";
import { toast } from "sonner";

const TYPE_ICON: Record<AssetType, typeof File> = {
  IMAGE: Images,
  VIDEO: Video,
  AUDIO: AudioLines,
  DOCUMENT: FileText,
  OTHER: File,
};

export function AssetsView() {
  const { user } = useAuth();
  const canUpload = user ? hasPermission(user.role, "assets:upload") : false;
  const canDelete = user ? hasPermission(user.role, "assets:delete") : false;
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("ALL");
  const [projectId, setProjectId] = useState<string>("ALL");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [preview, setPreview] = useState<Asset | null>(null);
  const selection = useSelection<string>();

  const { data: projects } = useQuery({
    queryKey: ["projects", "", "ALL"],
    queryFn: () => api.get<Project[]>("/api/projects"),
  });

  const { data: assets, isLoading } = useQuery({
    queryKey: ["assets", q, type, projectId],
    queryFn: () => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (type !== "ALL") params.set("type", type);
      if (projectId !== "ALL") params.set("projectId", projectId);
      return api.get<Asset[]>(`/api/assets?${params.toString()}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.del(`/api/assets/${id}`),
    onSuccess: () => {
      toast.success("Asset deleted");
      qc.invalidateQueries({ queryKey: ["assets"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setPreview(null);
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to delete"),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => api.post<{ deleted: number }>("/api/assets/bulk", { ids, action: "delete" }),
    onSuccess: (res: { deleted: number }) => {
      toast.success(`${res.deleted} asset${res.deleted === 1 ? "" : "s"} deleted`);
      qc.invalidateQueries({ queryKey: ["assets"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      selection.exitSelectionMode();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to delete assets"),
  });

  const bulkTagMutation = useMutation({
    mutationFn: ({ ids, tags }: { ids: string[]; tags: string }) =>
      api.post<{ updated: number }>("/api/assets/bulk", { ids, action: "tag", tags }),
    onSuccess: (res: { updated: number }) => {
      toast.success(`${res.updated} asset${res.updated === 1 ? "" : "s"} tagged`);
      qc.invalidateQueries({ queryKey: ["assets"] });
      selection.exitSelectionMode();
      setBulkTagOpen(false);
      setBulkTagValue("");
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to tag assets"),
  });

  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  const [bulkTagValue, setBulkTagValue] = useState("");

  const allVisibleIds = (assets ?? []).map((a) => a.id);
  const allSelected = selection.selectedCount > 0 && allVisibleIds.every((id) => selection.isSelected(id));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Media Assets"
        description="Upload, organize and preview production files."
        icon={Images}
        actions={
          <div className="flex items-center gap-2">
            {canDelete && !selection.selectionMode && assets && assets.length > 0 && (
              <SelectModeButton active={false} onClick={selection.enterSelectionMode} />
            )}
            {selection.selectionMode && (
              <Button variant="outline" size="sm" onClick={selection.exitSelectionMode}>
                Cancel
              </Button>
            )}
            {canUpload && <Button onClick={() => setUploadOpen(true)}><Upload className="mr-2 h-4 w-4" /> Upload</Button>}
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {selection.selectionMode && assets && assets.length > 0 && (
          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5">
            <Checkbox
              id="select-all-assets"
              checked={allSelected}
              onCheckedChange={(v) => v ? selection.selectAll(allVisibleIds) : selection.clearAll()}
            />
            <Label htmlFor="select-all-assets" className="cursor-pointer text-sm font-medium">
              {allSelected ? "Deselect all" : "Select all"}
            </Label>
          </div>
        )}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search assets…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All types</SelectItem>
            {Object.entries(ASSET_TYPE_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={projectId} onValueChange={setProjectId}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="All projects" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All projects</SelectItem>
            {projects?.map((p) => <SelectItem key={p.id} value={p.id}>{p.code} — {p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !assets || assets.length === 0 ? (
        <EmptyState
          icon={Images}
          illustration="media"
          title="No assets found"
          description={canUpload ? "Upload your first media file to get started." : "No media assets match your filters."}
          action={canUpload && <Button onClick={() => setUploadOpen(true)}><Upload className="mr-2 h-4 w-4" /> Upload</Button>}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {assets.map((a) => (
            <AssetCard
              key={a.id}
              asset={a}
              onOpen={() => setPreview(a)}
              selectionMode={selection.selectionMode}
              isSelected={selection.isSelected(a.id)}
              onToggleSelect={() => selection.toggle(a.id)}
            />
          ))}
        </div>
      )}

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} projects={projects ?? []} />
      <AssetPreviewDialog asset={preview} onClose={() => setPreview(null)} canDelete={canDelete} onDelete={() => preview && deleteMutation.mutate(preview.id)} />

      {canDelete && (
        <BulkActionBar selectedCount={selection.selectedCount} onCancel={selection.exitSelectionMode}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setBulkTagValue(""); setBulkTagOpen(true); }}
          >
            <Tags className="mr-1.5 h-3.5 w-3.5" /> Tag
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              if (confirm(`Delete ${selection.selectedCount} selected asset${selection.selectedCount === 1 ? "" : "s"}?`)) {
                bulkDeleteMutation.mutate(selection.selectedIds);
              }
            }}
            disabled={bulkDeleteMutation.isPending}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete selected
          </Button>
        </BulkActionBar>
      )}

      {/* Bulk tag dialog */}
      <Dialog open={bulkTagOpen} onOpenChange={setBulkTagOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Tag {selection.selectedCount} asset{selection.selectedCount === 1 ? "" : "s"}</DialogTitle>
            <DialogDescription>Replace the tags on all selected assets. Use comma-separated values.</DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Input
              placeholder="hero, v3, approved"
              value={bulkTagValue}
              onChange={(e) => setBulkTagValue(e.target.value)}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkTagOpen(false)}>Cancel</Button>
            <Button
              onClick={() => bulkTagMutation.mutate({ ids: selection.selectedIds, tags: bulkTagValue })}
              disabled={bulkTagMutation.isPending || !bulkTagValue.trim()}
            >
              {bulkTagMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Apply tags
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AssetCard({
  asset,
  onOpen,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
}: {
  asset: Asset;
  onOpen: () => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: () => void;
}) {
  const Icon = TYPE_ICON[asset.type];
  return (
    <Card
      className={cn(
        "group overflow-hidden transition-all",
        selectionMode && "cursor-pointer",
        isSelected
          ? "ring-2 ring-primary border-primary shadow-md"
          : "hover:shadow-md",
        !selectionMode && "cursor-pointer"
      )}
      onClick={selectionMode ? onToggleSelect : undefined}
    >
      <div className="relative">
        <button onClick={!selectionMode ? onOpen : undefined} className="block w-full" disabled={selectionMode}>
          <div className="relative aspect-square bg-muted">
            {asset.thumbnailUrl ? (
              <img src={asset.thumbnailUrl} alt={asset.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Icon className="h-10 w-10 text-muted-foreground/50" />
              </div>
            )}
            <div className="absolute left-2 top-2">
              <Badge variant="secondary" className="bg-background/90 text-xs backdrop-blur">
                <Icon className="mr-1 h-3 w-3" /> {asset.type}
              </Badge>
            </div>
          </div>
        </button>
        {selectionMode && (
          <div className="absolute right-2 top-2 z-10">
            <div className={cn(
              "flex h-6 w-6 items-center justify-center rounded-md border-2 transition-all",
              isSelected ? "border-primary bg-primary text-primary-foreground" : "border-background bg-background/80 shadow-sm"
            )}>
              {isSelected && <CheckSquare className="h-3.5 w-3.5" />}
            </div>
          </div>
        )}
        {isSelected && !selectionMode && (
          <div className="absolute inset-0 bg-primary/5" />
        )}
      </div>
      <CardContent className="p-3">
        <p className="truncate text-sm font-medium">{asset.name}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{asset.item?.name ?? asset.originalName}</p>
        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{formatBytes(asset.size)}</span>
          <span>{timeAgo(asset.createdAt)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function UploadDialog({
  open,
  onOpenChange,
  projects,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projects: Project[];
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [projectId, setProjectId] = useState("");
  const [itemId, setItemId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const { data: items } = useQuery({
    queryKey: ["items", projectId, "", ],
    queryFn: () => api.get<{ id: string; name: string }[]>(`/api/items?projectId=${projectId}`),
    enabled: !!projectId,
  });

  function reset() {
    setFile(null); setProjectId(""); setItemId(""); setName(""); setDescription(""); setTags("");
  }

  async function handleUpload() {
    if (!file || !projectId) {
      toast.error("Please select a file and project");
      return;
    }
    setSaving(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("projectId", projectId);
      if (itemId) form.append("itemId", itemId);
      if (name) form.append("name", name);
      if (description) form.append("description", description);
      if (tags) form.append("tags", tags);
      await api.upload("/api/assets", form);
      toast.success("Asset uploaded");
      qc.invalidateQueries({ queryKey: ["assets"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      reset();
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Upload failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload media asset</DialogTitle>
          <DialogDescription>Images, video, audio or documents up to 4 MB.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors",
              dragOver ? "border-primary bg-primary/5" : "border-border",
              file && "border-emerald-400 bg-emerald-50/50"
            )}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) { setFile(f); if (!name) setName(f.name.replace(/\.[^.]+$/, "")); }
            }}
          >
            {file ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <Paperclip className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(file.size)} · {file.type || "unknown"}</p>
                <Button variant="ghost" size="sm" onClick={() => setFile(null)}><X className="mr-1 h-3 w-3" /> Remove</Button>
              </>
            ) : (
              <>
                <Upload className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium">Drag & drop or click to browse</p>
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>Choose file</Button>
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) { setFile(f); if (!name) setName(f.name.replace(/\.[^.]+$/, "")); }
                  }}
                />
              </>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Project</Label>
            <Select value={projectId} onValueChange={(v) => { setProjectId(v); setItemId(""); }}>
              <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.code} — {p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {projectId && items && items.length > 0 && (
            <div className="space-y-1.5">
              <Label>Link to item (optional)</Label>
              <Select value={itemId} onValueChange={setItemId}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {items.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="a-name">Display name</Label>
            <Input id="a-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={file?.name ?? "Asset name"} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="a-tags">Tags (comma separated)</Label>
            <Input id="a-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="hero, v3, approved" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleUpload} disabled={saving || !file}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssetPreviewDialog({
  asset,
  onClose,
  canDelete,
  onDelete,
}: {
  asset: Asset | null;
  onClose: () => void;
  canDelete: boolean;
  onDelete: () => void;
}) {
  if (!asset) return null;
  const Icon = TYPE_ICON[asset.type];
  return (
    <Dialog open={!!asset} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="pr-8">{asset.name}</DialogTitle>
          <DialogDescription>{asset.originalName}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-center rounded-lg border bg-muted p-2">
            {asset.type === "IMAGE" && asset.url ? (
              <img src={asset.url} alt={asset.name} className="max-h-[50vh] rounded object-contain" />
            ) : asset.type === "VIDEO" && asset.url ? (
              <video src={asset.url} controls className="max-h-[50vh] rounded" />
            ) : asset.type === "AUDIO" && asset.url ? (
              <div className="w-full max-w-md p-6">
                <AudioLines className="mx-auto mb-3 h-12 w-12 text-primary" />
                <audio src={asset.url} controls className="w-full" />
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-12">
                <Icon className="h-16 w-16 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">Preview not available</p>
                {asset.url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={asset.url} download={asset.originalName}><Download className="mr-2 h-3.5 w-3.5" /> Download file</a>
                  </Button>
                )}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div><Label className="text-xs text-muted-foreground">Type</Label><p className="font-medium">{asset.type}</p></div>
            <div><Label className="text-xs text-muted-foreground">Size</Label><p className="font-medium">{formatBytes(asset.size)}</p></div>
            <div><Label className="text-xs text-muted-foreground">MIME</Label><p className="truncate font-medium">{asset.mimeType}</p></div>
            <div><Label className="text-xs text-muted-foreground">Uploaded</Label><p className="font-medium">{formatDate(asset.createdAt)}</p></div>
          </div>
          {asset.uploadedBy && (
            <div className="flex items-center gap-2 text-sm">
              <Avatar className="h-6 w-6"><AvatarImage src={asset.uploadedBy.avatar ?? undefined} /><AvatarFallback className="text-[9px]">{asset.uploadedBy.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
              <span className="text-muted-foreground">Uploaded by</span>
              <span className="font-medium">{asset.uploadedBy.name}</span>
            </div>
          )}
          {asset.tags && (
            <div className="flex flex-wrap gap-1.5">
              {asset.tags.split(",").map((t) => <Badge key={t} variant="secondary" className="text-xs">{t.trim()}</Badge>)}
            </div>
          )}
        </div>
        <DialogFooter>
          {canDelete && (
            <Button variant="destructive" className="mr-auto" onClick={onDelete}>
              <Trash2 className="mr-2 h-4 w-4" /> Delete
            </Button>
          )}
          {asset.url && (
            <Button variant="outline" asChild>
              <a href={asset.url} download={asset.originalName}><Download className="mr-2 h-4 w-4" /> Download</a>
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
