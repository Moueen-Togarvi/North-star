import type { Permission, Role } from "./constants";
import { PERMISSIONS } from "./constants";
import {
  LayoutDashboard,
  FolderKanban,
  KanbanSquare,
  Images,
  Users,
  FileCheck2,
  ScrollText,
  BarChart3,
  ShieldCheck,
  History,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type ViewId =
  | "dashboard"
  | "projects"
  | "workflow"
  | "assets"
  | "performers"
  | "approvals"
  | "rights"
  | "reports"
  | "users"
  | "activity"
  | "settings";

export interface NavItem {
  id: ViewId;
  label: string;
  icon: LucideIcon;
  permission: Permission;
  group: "main" | "admin";
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard:view", group: "main", description: "Overview & recent activity" },
  { id: "projects", label: "Projects", icon: FolderKanban, permission: "dashboard:view", group: "main", description: "Manage productions & scenes" },
  { id: "workflow", label: "Workflow Board", icon: KanbanSquare, permission: "dashboard:view", group: "main", description: "Scenes, shots & items" },
  { id: "assets", label: "Media Assets", icon: Images, permission: "dashboard:view", group: "main", description: "Upload & organize files" },
  { id: "performers", label: "Performers", icon: Users, permission: "dashboard:view", group: "main", description: "Talent & contributors" },
  { id: "approvals", label: "Approvals", icon: FileCheck2, permission: "dashboard:view", group: "main", description: "Review & approval requests" },
  { id: "rights", label: "Rights & Usage", icon: ScrollText, permission: "dashboard:view", group: "main", description: "Usage condition records" },
  { id: "reports", label: "Reports", icon: BarChart3, permission: "reports:view", group: "main", description: "Export CSV & PDF" },
  { id: "users", label: "User Management", icon: ShieldCheck, permission: "users:manage", group: "admin", description: "Roles & access" },
  { id: "activity", label: "Activity Log", icon: History, permission: "activity:view", group: "admin", description: "Audit trail" },
  { id: "settings", label: "Settings", icon: Settings, permission: "dashboard:view", group: "admin", description: "Workspace & demo data" },
];

export function navForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => PERMISSIONS[role]?.includes(item.permission));
}
