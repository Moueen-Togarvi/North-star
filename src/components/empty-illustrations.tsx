"use client";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

// Custom SVG illustrations for empty states. Each illustration is a themed
// scene rendered with inline SVG + gradients, providing a more premium feel
// than a generic icon-in-a-circle.

type IllustrationProps = { className?: string };

function FolderIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="folder-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="folder-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ddd6fe" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <path d="M12 28 Q12 22 18 22 L42 22 L50 30 L102 30 Q108 30 108 36 L108 80 Q108 86 102 86 L18 86 Q12 86 12 80 Z" fill="url(#folder-back)" opacity="0.5" />
      <path d="M12 38 Q12 32 18 32 L102 32 Q108 32 108 38 L108 82 Q108 88 102 88 L18 88 Q12 88 12 82 Z" fill="url(#folder-g)" />
      <rect x="28" y="48" width="44" height="4" rx="2" fill="#fff" opacity="0.5" />
      <rect x="28" y="58" width="32" height="4" rx="2" fill="#fff" opacity="0.35" />
      <rect x="28" y="68" width="38" height="4" rx="2" fill="#fff" opacity="0.3" />
    </svg>
  );
}

function KanbanIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="20" width="32" height="64" rx="4" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1.5" />
      <rect x="44" y="20" width="32" height="64" rx="4" fill="#fef3c7" stroke="#fde68a" strokeWidth="1.5" />
      <rect x="80" y="20" width="32" height="64" rx="4" fill="#d1fae5" stroke="#a7f3d0" strokeWidth="1.5" />
      <rect x="12" y="28" width="24" height="14" rx="2" fill="#fff" stroke="#cbd5e1" strokeWidth="1" />
      <rect x="12" y="46" width="24" height="14" rx="2" fill="#fff" stroke="#cbd5e1" strokeWidth="1" />
      <rect x="48" y="28" width="24" height="14" rx="2" fill="#fff" stroke="#fcd34d" strokeWidth="1" />
      <rect x="84" y="28" width="24" height="14" rx="2" fill="#fff" stroke="#6ee7b7" strokeWidth="1" />
      <circle cx="24" cy="35" r="2" fill="#94a3b8" />
      <circle cx="60" cy="35" r="2" fill="#f59e0b" />
      <circle cx="96" cy="35" r="2" fill="#10b981" />
    </svg>
  );
}

function MediaIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="media-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <rect x="16" y="18" width="88" height="64" rx="8" fill="url(#media-g)" opacity="0.15" />
      <rect x="16" y="18" width="88" height="64" rx="8" fill="none" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 3" />
      <circle cx="60" cy="50" r="14" fill="url(#media-g)" />
      <path d="M55 44 L68 50 L55 56 Z" fill="#fff" />
      <circle cx="32" cy="32" r="3" fill="#10b981" opacity="0.4" />
      <circle cx="88" cy="68" r="2" fill="#10b981" opacity="0.3" />
    </svg>
  );
}

function UsersIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="users-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="38" r="12" fill="url(#users-g)" opacity="0.8" />
      <path d="M28 78 Q28 58 48 58 Q68 58 68 78 Z" fill="url(#users-g)" opacity="0.8" />
      <circle cx="76" cy="42" r="9" fill="url(#users-g)" opacity="0.5" />
      <path d="M62 78 Q62 62 76 62 Q90 62 90 78 Z" fill="url(#users-g)" opacity="0.5" />
    </svg>
  );
}

function ApprovalIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="check-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect x="20" y="18" width="80" height="64" rx="8" fill="#fff" stroke="#a7f3d0" strokeWidth="1.5" />
      <rect x="32" y="30" width="40" height="3" rx="1.5" fill="#d1fae5" />
      <rect x="32" y="40" width="56" height="3" rx="1.5" fill="#d1fae5" />
      <rect x="32" y="50" width="32" height="3" rx="1.5" fill="#d1fae5" />
      <circle cx="84" cy="66" r="14" fill="url(#check-g)" />
      <path d="M78 66 L82 70 L90 62" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function ActivityIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="20" y1="80" x2="100" y2="80" stroke="#e2e8f0" strokeWidth="1.5" />
      <path d="M20 80 L40 80 L48 50 L60 50 L68 30 L84 30 L92 60 L100 60" stroke="#8b5cf6" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="50" r="3" fill="#8b5cf6" />
      <circle cx="68" cy="30" r="3" fill="#8b5cf6" />
      <circle cx="92" cy="60" r="3" fill="#8b5cf6" />
    </svg>
  );
}

function SearchIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="44" r="20" fill="#ede9fe" stroke="#8b5cf6" strokeWidth="2" />
      <path d="M64 58 L82 78" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" />
      <rect x="42" y="38" width="16" height="3" rx="1.5" fill="#c4b5fd" />
      <rect x="42" y="46" width="10" height="3" rx="1.5" fill="#c4b5fd" />
    </svg>
  );
}

function GenericIllustration({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 120 100" className={cn("h-24 w-28", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="30" y="24" width="60" height="52" rx="8" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="5 3" />
      <circle cx="60" cy="44" r="8" fill="#cbd5e1" />
      <rect x="44" y="58" width="32" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="48" y="65" width="24" height="3" rx="1.5" fill="#e2e8f0" />
    </svg>
  );
}

// Map of illustration keys to components.
export const ILLUSTRATIONS = {
  folder: FolderIllustration,
  kanban: KanbanIllustration,
  media: MediaIllustration,
  users: UsersIllustration,
  approval: ApprovalIllustration,
  activity: ActivityIllustration,
  search: SearchIllustration,
  generic: GenericIllustration,
} as const;

export type IllustrationKey = keyof typeof ILLUSTRATIONS;

// Enhanced EmptyState with optional SVG illustration.
export function IllustratedEmptyState({
  illustration,
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  illustration?: IllustrationKey;
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  const Illustration = illustration ? ILLUSTRATIONS[illustration] : null;
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-12 text-center", className)}>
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
    </div>
  );
}
