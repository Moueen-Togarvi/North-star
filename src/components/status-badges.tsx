"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  PROJECT_STATUS_META,
  ITEM_STATUS_META,
  APPROVAL_STATUS_META,
  PERFORMER_STATUS_META,
  PRIORITY_META,
  type ProjectStatus,
  type ItemStatus,
  type ApprovalStatus,
} from "@/lib/constants";

export function ProjectStatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  const meta = PROJECT_STATUS_META[status];
  return (
    <Badge variant="outline" className={cn("font-medium", meta.badge, className)}>
      {meta.label}
    </Badge>
  );
}

export function ItemStatusBadge({ status, className }: { status: ItemStatus; className?: string }) {
  const meta = ITEM_STATUS_META[status];
  return (
    <Badge variant="outline" className={cn("font-medium", meta.badge, className)}>
      <span className={cn("mr-1 h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </Badge>
  );
}

export function ApprovalStatusBadge({ status, className }: { status: ApprovalStatus; className?: string }) {
  const meta = APPROVAL_STATUS_META[status];
  return (
    <Badge variant="outline" className={cn("font-medium", meta.badge, className)}>
      <span className={cn("mr-1 h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </Badge>
  );
}

export function PerformerStatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = PERFORMER_STATUS_META[status] ?? PERFORMER_STATUS_META.INACTIVE;
  return (
    <Badge variant="outline" className={cn("font-medium", meta.badge, className)}>
      {meta.label}
    </Badge>
  );
}

export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.MEDIUM;
  return (
    <Badge variant="outline" className={cn("font-medium", meta.badge, className)}>
      {meta.label}
    </Badge>
  );
}

export function RoleBadge({ role, className }: { role: string; className?: string }) {
  const map: Record<string, string> = {
    ADMIN: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-900",
    INTERNAL: "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-900",
    REVIEWER: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900",
    PERFORMER: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900",
  };
  const labels: Record<string, string> = {
    ADMIN: "Admin",
    INTERNAL: "Internal",
    REVIEWER: "Reviewer",
    PERFORMER: "Performer",
  };
  return (
    <Badge variant="outline" className={cn("font-medium", map[role] ?? map.INTERNAL, className)}>
      {labels[role] ?? role}
    </Badge>
  );
}
