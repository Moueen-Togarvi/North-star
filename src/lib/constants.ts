// Shared domain constants — used by both server and client.

export type Role = "ADMIN" | "INTERNAL" | "REVIEWER" | "PERFORMER";

export const ROLES: Role[] = ["ADMIN", "INTERNAL", "REVIEWER", "PERFORMER"];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  INTERNAL: "Internal Production",
  REVIEWER: "External Reviewer",
  PERFORMER: "Performer / Rep",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ADMIN: "Full access. Manage users, workspaces, and all modules.",
  INTERNAL: "Create and manage projects, assets, workflow, and approvals.",
  REVIEWER: "Review and approve/reject approval requests assigned to them.",
  PERFORMER: "View their own approvals, rights records, and assigned items.",
};

// Permission matrix: which roles can perform which actions.
export type Permission =
  | "dashboard:view"
  | "users:manage"
  | "projects:create"
  | "projects:edit"
  | "projects:delete"
  | "workflow:manage"
  | "assets:upload"
  | "assets:delete"
  | "performers:manage"
  | "approvals:create"
  | "approvals:decide"
  | "rights:manage"
  | "reports:view"
  | "activity:view"
  | "settings:manage";

export const PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN: [
    "dashboard:view",
    "users:manage",
    "projects:create",
    "projects:edit",
    "projects:delete",
    "workflow:manage",
    "assets:upload",
    "assets:delete",
    "performers:manage",
    "approvals:create",
    "approvals:decide",
    "rights:manage",
    "reports:view",
    "activity:view",
    "settings:manage",
  ],
  INTERNAL: [
    "dashboard:view",
    "projects:create",
    "projects:edit",
    "workflow:manage",
    "assets:upload",
    "assets:delete",
    "performers:manage",
    "approvals:create",
    "rights:manage",
    "reports:view",
    "activity:view",
  ],
  REVIEWER: ["dashboard:view", "approvals:decide", "reports:view"],
  PERFORMER: ["dashboard:view", "reports:view"],
};

export function hasPermission(role: Role, perm: Permission): boolean {
  return PERMISSIONS[role]?.includes(perm) ?? false;
}

// Project status
export type ProjectStatus =
  | "PLANNING"
  | "IN_PROGRESS"
  | "REVIEW"
  | "APPROVED"
  | "ARCHIVED";

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; color: string; badge: string }
> = {
  PLANNING: { label: "Planning", color: "slate", badge: "bg-slate-100 text-slate-700 border-slate-200" },
  IN_PROGRESS: { label: "In Progress", color: "amber", badge: "bg-amber-100 text-amber-700 border-amber-200" },
  REVIEW: { label: "In Review", color: "violet", badge: "bg-violet-100 text-violet-700 border-violet-200" },
  APPROVED: { label: "Approved", color: "emerald", badge: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  ARCHIVED: { label: "Archived", color: "zinc", badge: "bg-zinc-100 text-zinc-600 border-zinc-200" },
};

// Item status (workflow board columns)
export type ItemStatus =
  | "BACKLOG"
  | "IN_PROGRESS"
  | "REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "ON_HOLD";

export const ITEM_STATUSES: ItemStatus[] = [
  "BACKLOG",
  "IN_PROGRESS",
  "REVIEW",
  "APPROVED",
  "REJECTED",
  "ON_HOLD",
];

export const ITEM_STATUS_META: Record<
  ItemStatus,
  { label: string; badge: string; dot: string }
> = {
  BACKLOG: { label: "Backlog", badge: "bg-slate-100 text-slate-600 border-slate-200", dot: "bg-slate-400" },
  IN_PROGRESS: { label: "In Progress", badge: "bg-amber-100 text-amber-700 border-amber-200", dot: "bg-amber-500" },
  REVIEW: { label: "In Review", badge: "bg-violet-100 text-violet-700 border-violet-200", dot: "bg-violet-500" },
  APPROVED: { label: "Approved", badge: "bg-emerald-100 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  REJECTED: { label: "Rejected", badge: "bg-rose-100 text-rose-700 border-rose-200", dot: "bg-rose-500" },
  ON_HOLD: { label: "On Hold", badge: "bg-zinc-100 text-zinc-600 border-zinc-200", dot: "bg-zinc-400" },
};

// Approval status
export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUESTED"
  | "EXPIRED"
  | "WITHDRAWN";

export const APPROVAL_STATUS_META: Record<
  ApprovalStatus,
  { label: string; badge: string; dot: string }
> = {
  PENDING: { label: "Pending", badge: "bg-amber-100 text-amber-700 border-amber-200", dot: "bg-amber-500" },
  APPROVED: { label: "Approved", badge: "bg-emerald-100 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  REJECTED: { label: "Rejected", badge: "bg-rose-100 text-rose-700 border-rose-200", dot: "bg-rose-500" },
  REVISION_REQUESTED: { label: "Revision Requested", badge: "bg-orange-100 text-orange-700 border-orange-200", dot: "bg-orange-500" },
  EXPIRED: { label: "Expired", badge: "bg-zinc-100 text-zinc-500 border-zinc-200", dot: "bg-zinc-400" },
  WITHDRAWN: { label: "Withdrawn", badge: "bg-slate-100 text-slate-500 border-slate-200", dot: "bg-slate-400" },
};

// Usage types
export type UsageType =
  | "BROADCAST"
  | "STREAMING"
  | "SOCIAL_MEDIA"
  | "PRINT"
  | "EVENTS"
  | "INTERNAL"
  | "OTHER";

export const USAGE_TYPE_LABELS: Record<UsageType, string> = {
  BROADCAST: "Broadcast / TV",
  STREAMING: "Streaming / VOD",
  SOCIAL_MEDIA: "Social Media",
  PRINT: "Print",
  EVENTS: "Events",
  INTERNAL: "Internal Use",
  OTHER: "Other",
};

// Item types
export type ItemType = "SHOT" | "SCENE" | "ASSET_REFERENCE" | "DELIVERABLE" | "OTHER";

// Asset types
export type AssetType = "IMAGE" | "VIDEO" | "AUDIO" | "DOCUMENT" | "OTHER";

export const ASSET_TYPE_META: Record<
  AssetType,
  { label: string; icon: string }
> = {
  IMAGE: { label: "Image", icon: "ImageIcon" },
  VIDEO: { label: "Video", icon: "Video" },
  AUDIO: { label: "Audio", icon: "AudioLines" },
  DOCUMENT: { label: "Document", icon: "FileText" },
  OTHER: { label: "Other", icon: "File" },
};

// Performer types
export type PerformerType =
  | "ACTOR"
  | "VOICE_ARTIST"
  | "MODEL"
  | "MUSICIAN"
  | "CREW"
  | "DIRECTOR"
  | "OTHER";

export const PERFORMER_TYPE_LABELS: Record<PerformerType, string> = {
  ACTOR: "Actor",
  VOICE_ARTIST: "Voice Artist",
  MODEL: "Model",
  MUSICIAN: "Musician",
  CREW: "Crew",
  DIRECTOR: "Director",
  OTHER: "Other",
};

export const PERFORMER_STATUS_META: Record<
  string,
  { label: string; badge: string }
> = {
  ACTIVE: { label: "Active", badge: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  PENDING: { label: "Pending", badge: "bg-amber-100 text-amber-700 border-amber-200" },
  ON_HOLD: { label: "On Hold", badge: "bg-orange-100 text-orange-700 border-orange-200" },
  INACTIVE: { label: "Inactive", badge: "bg-zinc-100 text-zinc-600 border-zinc-200" },
};

export const PRIORITY_META: Record<string, { label: string; badge: string }> = {
  LOW: { label: "Low", badge: "bg-slate-100 text-slate-600 border-slate-200" },
  MEDIUM: { label: "Medium", badge: "bg-sky-100 text-sky-700 border-sky-200" },
  HIGH: { label: "High", badge: "bg-orange-100 text-orange-700 border-orange-200" },
  URGENT: { label: "Urgent", badge: "bg-rose-100 text-rose-700 border-rose-200" },
};
