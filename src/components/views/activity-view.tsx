"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { ActivityLog } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { History, Loader2, Filter } from "lucide-react";
import { PageHeader, EmptyState, timeAgo, formatDateTime } from "@/components/shared";
import { cn } from "@/lib/utils";
import {
  FolderKanban, Layers, Images, FileCheck2, CheckCircle2, AlertTriangle, Users, Activity as ActivityIcon,
  type LucideIcon,
} from "lucide-react";

const ACTION_META: Record<string, { label: string; icon: LucideIcon; color: string }> = {
  "project.create": { label: "created project", icon: FolderKanban, color: "text-violet-600 bg-violet-100 dark:bg-violet-950" },
  "project.update": { label: "updated project", icon: FolderKanban, color: "text-violet-600 bg-violet-100 dark:bg-violet-950" },
  "project.delete": { label: "deleted project", icon: FolderKanban, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
  "scene.create": { label: "created scene", icon: Layers, color: "text-sky-600 bg-sky-100 dark:bg-sky-950" },
  "scene.delete": { label: "deleted scene", icon: Layers, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
  "asset.upload": { label: "uploaded asset", icon: Images, color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950" },
  "asset.delete": { label: "deleted asset", icon: Images, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
  "approval.create": { label: "requested approval", icon: FileCheck2, color: "text-amber-600 bg-amber-100 dark:bg-amber-950" },
  "approval.approve": { label: "approved", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950" },
  "approval.reject": { label: "rejected", icon: AlertTriangle, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
  "approval.revision": { label: "requested revision for", icon: AlertTriangle, color: "text-orange-600 bg-orange-100 dark:bg-orange-950" },
  "performer.create": { label: "added performer", icon: Users, color: "text-amber-600 bg-amber-100 dark:bg-amber-950" },
  "performer.delete": { label: "deleted performer", icon: Users, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
  "item.create": { label: "created item", icon: Layers, color: "text-sky-600 bg-sky-100 dark:bg-sky-950" },
  "item.update": { label: "updated item", icon: Layers, color: "text-sky-600 bg-sky-100 dark:bg-sky-950" },
  "item.delete": { label: "deleted item", icon: Layers, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
  "user.invite": { label: "invited user", icon: Users, color: "text-violet-600 bg-violet-100 dark:bg-violet-950" },
  "user.login": { label: "signed in", icon: ActivityIcon, color: "text-muted-foreground bg-muted" },
  "demo.seed": { label: "seeded demo data", icon: ActivityIcon, color: "text-violet-600 bg-violet-100 dark:bg-violet-950" },
};

export function ActivityView() {
  const [action, setAction] = useState("ALL");
  const [entityType, setEntityType] = useState("ALL");

  const { data: activities, isLoading } = useQuery({
    queryKey: ["activity", action, entityType],
    queryFn: () => {
      const params = new URLSearchParams();
      if (action !== "ALL") params.set("action", action);
      if (entityType !== "ALL") params.set("entityType", entityType);
      params.set("limit", "100");
      return api.get<ActivityLog[]>(`/api/activity?${params.toString()}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Activity Log" description="Audit trail of all actions across the workspace." icon={History} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Filters:</span>
        </div>
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="All actions" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All actions</SelectItem>
            {Object.keys(ACTION_META).map((a) => <SelectItem key={a} value={a}>{ACTION_META[a].label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={entityType} onValueChange={setEntityType}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="All entities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All entities</SelectItem>
            <SelectItem value="project">Projects</SelectItem>
            <SelectItem value="scene">Scenes</SelectItem>
            <SelectItem value="item">Items</SelectItem>
            <SelectItem value="asset">Assets</SelectItem>
            <SelectItem value="performer">Performers</SelectItem>
            <SelectItem value="approval">Approvals</SelectItem>
            <SelectItem value="user">Users</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !activities || activities.length === 0 ? (
        <EmptyState icon={History} illustration="activity" title="No activity" description="Actions performed in the workspace will be logged here." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ol className="relative divide-y">
              {activities.map((a) => {
                const meta = ACTION_META[a.action] ?? { label: a.action, icon: ActivityIcon, color: "text-muted-foreground bg-muted" };
                const Icon = meta.icon;
                return (
                  <li key={a.id} className="flex items-start gap-3 p-3.5">
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarImage src={a.user?.avatar ?? undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">{a.user?.name?.slice(0, 2).toUpperCase() ?? "??"}</AvatarFallback>
                    </Avatar>
                    <div className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", meta.color)}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{a.user?.name ?? "System"}</span>{" "}
                        <span className="text-muted-foreground">{meta.label}</span>{" "}
                        {a.entityName && <span className="font-medium">{a.entityName}</span>}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {a.entityType} · {formatDateTime(a.createdAt)} · {timeAgo(a.createdAt)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
