"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { DashboardStats } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  Images,
  Layers,
  ScrollText,
  Users,
  FileCheck2,
  Plus,
  Upload,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { PageHeader, StatCard, timeAgo, EmptyState } from "@/components/shared";
import { ApprovalStatusBadge } from "@/components/status-badges";
import { ItemStatusBadge } from "@/components/status-badges";
import { ITEM_STATUS_META, APPROVAL_STATUS_META, ROLE_LABELS, hasPermission, type Permission, type Role } from "@/lib/constants";
import { AnimatedBar, AnimatedDonut, FadeInList, FadeInItem } from "@/components/animated-charts";
import { cn } from "@/lib/utils";
import type { ViewId } from "@/lib/nav";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { motion } from "framer-motion";

const QUICK_ACTIONS: { label: string; icon: LucideIcon; view: ViewId; permission: Permission }[] = [
  { label: "New project", icon: Plus, view: "projects", permission: "projects:create" },
  { label: "Upload files", icon: Upload, view: "assets", permission: "assets:upload" },
  { label: "Add performer", icon: UserPlus, view: "performers", permission: "performers:manage" },
];

function QuickActions({ role, onNavigate }: { role: Role; onNavigate: (v: ViewId) => void }) {
  const actions = QUICK_ACTIONS.filter((a) => hasPermission(role, a.permission));
  if (actions.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map(({ label, icon: Icon, view }) => (
        <Button key={label} variant="outline" size="sm" onClick={() => onNavigate(view)}>
          <Icon className="mr-2 h-4 w-4" />
          {label}
        </Button>
      ))}
    </div>
  );
}

export function DashboardView({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<DashboardStats>("/api/dashboard"),
  });

  const isReviewer = user?.role === "REVIEWER";
  const myPendingApprovals = isReviewer && data
    ? data.pendingApprovals.filter((a) => a.reviewerId === user.id)
    : data?.pendingApprovals ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={user ? `Welcome back, ${user.name.split(" ")[0]}` : "Dashboard"}
        description={
          isReviewer
            ? "Approvals awaiting your review and recent activity."
            : "Production overview, pending approvals & recent activity."
        }
        icon={Activity}
        actions={
          <Button variant="outline" onClick={() => onNavigate("reports")}>
            <ScrollText className="mr-2 h-4 w-4" />
            Reports
          </Button>
        }
      />

      {isLoading || !data ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {/* Reviewer-focused "needs your attention" banner */}
          {isReviewer && myPendingApprovals.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 dark:border-amber-900 dark:from-amber-950/40 dark:to-orange-950/40">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                      <Clock className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">
                        {myPendingApprovals.length} approval{myPendingApprovals.length === 1 ? "" : "s"} need your review
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Review and decide on pending requests assigned to you.
                      </p>
                    </div>
                  </div>
                  <Button size="sm" className="bg-amber-600 hover:bg-amber-700" onClick={() => onNavigate("approvals")}>
                    Review now <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Quick-action buttons */}
          {user && <QuickActions role={user.role} onNavigate={onNavigate} />}

          {/* Stat cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Active Projects"
              value={data.projects.total}
              icon={FolderKanban}
              tone="violet"
              hint={`${data.projects.byStatus.IN_PROGRESS ?? 0} in production`}
              onClick={() => onNavigate("projects")}
            />
            <StatCard
              label="Workflow Items"
              value={data.items.total}
              icon={Layers}
              tone="sky"
              hint={`${data.items.byStatus.REVIEW ?? 0} in review`}
              onClick={() => onNavigate("workflow")}
            />
            <StatCard
              label="Media Assets"
              value={data.assets.total}
              icon={Images}
              tone="emerald"
              hint={`${data.approvals.pending} pending approvals`}
              onClick={() => onNavigate("assets")}
            />
            <StatCard
              label="Performers"
              value={data.performers.total}
              icon={Users}
              tone="amber"
              hint={`${data.performers.active} active`}
              onClick={() => onNavigate("performers")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Approval funnel */}
            <Card className="lg:col-span-1">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileCheck2 className="h-4 w-4 text-primary" />
                  Approval Funnel
                </CardTitle>
                <CardDescription>Across all projects</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <FunnelRow
                  icon={Clock}
                  label="Pending"
                  value={data.approvals.pending}
                  total={data.approvals.total}
                  color="bg-amber-500"
                  delay={0.05}
                />
                <FunnelRow
                  icon={CheckCircle2}
                  label="Approved"
                  value={data.approvals.approved}
                  total={data.approvals.total}
                  color="bg-emerald-500"
                  delay={0.12}
                />
                <FunnelRow
                  icon={AlertTriangle}
                  label="Revision Requested"
                  value={data.approvals.revision}
                  total={data.approvals.total}
                  color="bg-orange-500"
                  delay={0.19}
                />
                <FunnelRow
                  icon={AlertTriangle}
                  label="Rejected"
                  value={data.approvals.rejected}
                  total={data.approvals.total}
                  color="bg-rose-500"
                  delay={0.26}
                />
                <div className="border-t pt-2 text-xs text-muted-foreground">
                  {data.approvals.total} total approval requests
                </div>
              </CardContent>
            </Card>

            {/* Item status donut */}
            <Card className="lg:col-span-1">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Layers className="h-4 w-4 text-primary" />
                  Workflow Status
                </CardTitle>
                <CardDescription>Items by status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <AnimatedDonut
                    size={116}
                    strokeWidth={13}
                    centerLabel={String(data.items.total)}
                    centerSub="items"
                    segments={[
                      { value: data.items.byStatus.BACKLOG ?? 0, color: "text-slate-400", label: "Backlog" },
                      { value: data.items.byStatus.IN_PROGRESS ?? 0, color: "text-amber-500", label: "In Progress" },
                      { value: data.items.byStatus.REVIEW ?? 0, color: "text-violet-500", label: "In Review" },
                      { value: data.items.byStatus.APPROVED ?? 0, color: "text-emerald-500", label: "Approved" },
                      { value: data.items.byStatus.REJECTED ?? 0, color: "text-rose-500", label: "Rejected" },
                      { value: data.items.byStatus.ON_HOLD ?? 0, color: "text-zinc-400", label: "On Hold" },
                    ]}
                  />
                  <div className="flex-1 space-y-1.5">
                    {(["BACKLOG", "IN_PROGRESS", "REVIEW", "APPROVED", "REJECTED", "ON_HOLD"] as const).map((s) => {
                      const count = data.items.byStatus[s] ?? 0;
                      const meta = ITEM_STATUS_META[s];
                      return (
                        <div key={s} className="flex items-center gap-2 text-xs">
                          <span className={cn("h-2 w-2 rounded-full", meta.dot)} />
                          <span className="text-muted-foreground">{meta.label}</span>
                          <span className="ml-auto font-medium">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pending approvals list */}
            <Card className="lg:col-span-1">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Clock className="h-4 w-4 text-primary" />
                    Pending Approvals
                  </CardTitle>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onNavigate("approvals")}>
                    View all <ArrowRight className="ml-1 h-3 w-3" />
                  </Button>
                </div>
                <CardDescription>Needs reviewer action</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.pendingApprovals.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No pending approvals</p>
                ) : (
                  <FadeInList stagger={0.06}>
                    {data.pendingApprovals.slice(0, 4).map((a) => (
                      <FadeInItem key={a.id}>
                        <button
                          onClick={() => onNavigate("approvals")}
                          className="flex w-full items-start gap-3 rounded-lg border p-2.5 text-left transition-colors hover:bg-accent hover:shadow-sm"
                        >
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarImage src={a.performer?.avatarUrl ?? undefined} />
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {a.performer?.name?.slice(0, 2).toUpperCase() ?? "??"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{a.title}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {a.performer?.name ?? "—"} · {a.project?.code ?? ""}
                            </p>
                          </div>
                          <ApprovalStatusBadge status={a.status} />
                        </button>
                      </FadeInItem>
                    ))
                  }
                  </FadeInList>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent activity */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-primary" />
                  Recent Activity
                </CardTitle>
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onNavigate("activity")}>
                  Full log <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {data.recentActivity.length === 0 ? (
                <EmptyState icon={Activity} illustration="activity" title="No activity yet" description="Actions across the workspace will appear here." />
              ) : (
                <ol className="relative space-y-3 border-l pl-4">
                  {data.recentActivity.slice(0, 8).map((a) => {
                    const meta = ACTIVITY_META[a.action];
                    return (
                      <li key={a.id} className="relative">
                        <span className={cn("absolute -left-[1.3rem] flex h-6 w-6 items-center justify-center rounded-full border bg-background", meta?.color ?? "text-muted-foreground")}>
                          {(() => {
                            const Icon = meta?.icon ?? Activity;
                            return <Icon className="h-3 w-3" />;
                          })()}
                        </span>
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="text-sm font-medium">{a.user?.name ?? "System"}</span>
                          <span className="text-sm text-muted-foreground">{meta?.label ?? a.action}</span>
                          {a.entityName && <span className="text-sm font-medium">{a.entityName}</span>}
                          <span className="ml-auto text-xs text-muted-foreground">{timeAgo(a.createdAt)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function FunnelRow({
  icon: Icon,
  label,
  value,
  total,
  color,
  delay = 0,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  total: number;
  color: string;
  delay?: number;
}) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Icon className="h-3.5 w-3.5" />
          {label}
        </span>
        <span className="font-semibold">{value}</span>
      </div>
      <AnimatedBar value={value} total={total} color={color} delay={delay} showGlow />
    </div>
  );
}

const ACTIVITY_META: Record<string, { label: string; icon: LucideIcon; color: string }> = {
  "project.create": { label: "created project", icon: FolderKanban, color: "text-violet-600 bg-violet-50 border-violet-200" },
  "project.update": { label: "updated project", icon: FolderKanban, color: "text-violet-600 bg-violet-50 border-violet-200" },
  "scene.create": { label: "created scene", icon: Layers, color: "text-sky-600 bg-sky-50 border-sky-200" },
  "asset.upload": { label: "uploaded asset", icon: Images, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  "approval.create": { label: "requested approval", icon: FileCheck2, color: "text-amber-600 bg-amber-50 border-amber-200" },
  "approval.approve": { label: "approved", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  "approval.reject": { label: "rejected", icon: AlertTriangle, color: "text-rose-600 bg-rose-50 border-rose-200" },
  "approval.revision": { label: "requested revision for", icon: AlertTriangle, color: "text-orange-600 bg-orange-50 border-orange-200" },
  "performer.create": { label: "added performer", icon: Users, color: "text-amber-600 bg-amber-50 border-amber-200" },
  "item.update": { label: "updated item", icon: Layers, color: "text-sky-600 bg-sky-50 border-sky-200" },
  "user.invite": { label: "invited user", icon: Users, color: "text-violet-600 bg-violet-50 border-violet-200" },
  "user.login": { label: "signed in", icon: Activity, color: "text-muted-foreground bg-muted border-border" },
  "demo.seed": { label: "seeded demo data", icon: Activity, color: "text-violet-600 bg-violet-50 border-violet-200" },
};
