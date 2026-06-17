"use client";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { ReactNode } from "react";
import { ILLUSTRATIONS, type IllustrationKey } from "./empty-illustrations";

// ---- Formatting helpers ----

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso).getTime();
  if (isNaN(d)) return "—";
  const diff = Date.now() - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function daysUntil(iso: string | null | undefined): { label: string; tone: "overdue" | "soon" | "normal" | "none" } {
  if (!iso) return { label: "No due date", tone: "none" };
  const d = new Date(iso).getTime();
  if (isNaN(d)) return { label: "—", tone: "none" };
  const diff = d - Date.now();
  const days = Math.ceil(diff / 86400000);
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, tone: "overdue" };
  if (days === 0) return { label: "Due today", tone: "soon" };
  if (days <= 2) return { label: `Due in ${days}d`, tone: "soon" };
  return { label: `Due in ${days}d`, tone: "normal" };
}

// ---- Layout helpers ----

export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  illustration,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  illustration?: IllustrationKey;
}) {
  const Illustration = illustration ? ILLUSTRATIONS[illustration] : null;
  return (
    <Card className={cn("border-dashed", className)}>
      <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        {Illustration ? (
          <Illustration />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Icon className="h-6 w-6" />
          </div>
        )}
        <div>
          <p className="font-medium">{title}</p>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </CardContent>
    </Card>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "default",
  trend,
  onClick,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  hint?: string;
  tone?: "default" | "violet" | "emerald" | "amber" | "rose" | "sky";
  trend?: { value: string; direction: "up" | "down" | "neutral" };
  onClick?: () => void;
}) {
  const tones: Record<string, { icon: string; bar: string; glow: string }> = {
    default: { icon: "bg-muted text-muted-foreground", bar: "from-slate-400 to-slate-500", glow: "" },
    violet: { icon: "bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300", bar: "from-violet-500 to-purple-600", glow: "group-hover:shadow-violet-500/20" },
    emerald: { icon: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300", bar: "from-emerald-500 to-teal-600", glow: "group-hover:shadow-emerald-500/20" },
    amber: { icon: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-300", bar: "from-amber-500 to-orange-600", glow: "group-hover:shadow-amber-500/20" },
    rose: { icon: "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300", bar: "from-rose-500 to-pink-600", glow: "group-hover:shadow-rose-500/20" },
    sky: { icon: "bg-sky-100 text-sky-600 dark:bg-sky-950 dark:text-sky-300", bar: "from-sky-500 to-cyan-600", glow: "group-hover:shadow-sky-500/20" },
  };
  const t = tones[tone];
  const trendColor = trend?.direction === "up" ? "text-emerald-600" : trend?.direction === "down" ? "text-rose-600" : "text-muted-foreground";
  const TrendIcon = trend?.direction === "up" ? ArrowUpRight : trend?.direction === "down" ? ArrowDownRight : null;
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-card text-left transition-all duration-200",
        onClick && "hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/30",
        t.glow
      )}
    >
      {/* Top accent bar */}
      <div className={cn("h-1 w-full bg-gradient-to-r", t.bar)} />
      <div className="flex items-start gap-3.5 p-4">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105", t.icon)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <div className="mt-0.5 flex items-baseline gap-2">
            <p className="truncate text-2xl font-bold tracking-tight">{value}</p>
            {trend && TrendIcon && (
              <span className={cn("inline-flex items-center text-xs font-semibold", trendColor)}>
                <TrendIcon className="h-3 w-3" />
                {trend.value}
              </span>
            )}
          </div>
          {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
    </Comp>
  );
}
