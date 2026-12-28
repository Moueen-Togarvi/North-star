"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { ApprovalRequest } from "@/lib/types";
import type { ViewId } from "@/lib/nav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Clock, CheckCircle2, FileCheck2, Loader2 } from "lucide-react";
import { ApprovalStatusBadge } from "@/components/status-badges";
import { daysUntil } from "@/components/shared";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { hasPermission } from "@/lib/constants";

export function NotificationsBell({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { user } = useAuth();
  const canView = user ? hasPermission(user.role, "dashboard:view") : false;

  // Fetch pending approvals (reviewer sees assigned-to-them; others see all pending)
  const { data: pending, isLoading } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () => api.get<ApprovalRequest[]>("/api/approvals?status=PENDING"),
    enabled: canView,
    refetchInterval: 60_000, // refresh every minute
  });

  const count = pending?.length ?? 0;
  const isReviewer = user?.role === "REVIEWER";
  const myPending = isReviewer
    ? (pending ?? []).filter((a) => a.reviewerId === user.id)
    : pending ?? [];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" title="Notifications">
          <Bell className="h-4 w-4" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground ring-2 ring-background">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <p className="text-sm font-semibold">Pending Approvals</p>
          </div>
          {count > 0 && (
            <Badge variant="secondary" className="rounded-full text-xs">{count}</Badge>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : myPending.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium">All caught up!</p>
            <p className="text-xs text-muted-foreground">No pending approvals need your attention.</p>
          </div>
        ) : (
          <ScrollArea className="max-h-80">
            <ul className="divide-y">
              {myPending.slice(0, 8).map((a) => {
                const due = daysUntil(a.dueDate);
                return (
                  <li key={a.id}>
                    <button
                      onClick={() => onNavigate("approvals")}
                      className="flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-accent"
                    >
                      <Avatar className="mt-0.5 h-8 w-8 shrink-0">
                        <AvatarImage src={a.performer?.avatarUrl ?? undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                          {a.performer?.name?.slice(0, 2).toUpperCase() ?? "??"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium leading-tight">{a.title}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {a.performer?.name ?? "—"} · {a.project?.code ?? ""}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <ApprovalStatusBadge status={a.status} />
                          {a.dueDate && (
                            <span className={cn("inline-flex items-center gap-0.5 text-[10px]", due.tone === "overdue" && "text-rose-600", due.tone === "soon" && "text-amber-600")}>
                              <Clock className="h-2.5 w-2.5" />{due.label}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        )}

        {count > 0 && (
          <div className="border-t">
            <Button variant="ghost" size="sm" className="w-full justify-center rounded-none text-xs" onClick={() => onNavigate("approvals")}>
              <FileCheck2 className="mr-1.5 h-3.5 w-3.5" /> View all approvals
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
