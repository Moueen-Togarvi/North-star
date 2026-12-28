// Entity shapes returned by API routes (used by client components).
import type {
  Role,
  ProjectStatus,
  ItemStatus,
  ItemType,
  AssetType,
  PerformerType,
  ApprovalStatus,
  UsageType,
} from "./constants";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar: string | null;
  title: string | null;
  phone: string | null;
  active: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  code: string;
  description: string | null;
  status: ProjectStatus;
  ownerId: string;
  owner?: Pick<User, "id" | "name" | "avatar"> | null;
  startDate: string | null;
  dueDate: string | null;
  tags: string | null;
  coverColor: string;
  createdAt: string;
  updatedAt: string;
  _count?: { items: number; assets: number; approvals: number };
}

export interface Scene {
  id: string;
  projectId: string;
  name: string;
  code: string;
  description: string | null;
  sortOrder: number;
  shots?: Shot[];
  _count?: { items: number };
}

export interface Shot {
  id: string;
  sceneId: string;
  name: string;
  code: string;
  description: string | null;
  duration: string | null;
  sortOrder: number;
}

export interface Item {
  id: string;
  projectId: string;
  sceneId: string | null;
  shotId: string | null;
  name: string;
  type: ItemType;
  status: ItemStatus;
  description: string | null;
  assigneeId: string | null;
  assignee?: Pick<User, "id" | "name" | "avatar"> | null;
  priority: string;
  dueDate: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  _count?: { assets: number; approvals: number; performers: number; comments: number };
  performers?: { performer: Pick<Performer, "id" | "name" | "type" | "avatarUrl"> }[];
  scene?: Pick<Scene, "id" | "name" | "code"> | null;
  shot?: Pick<Shot, "id" | "name" | "code"> | null;
}

export interface Asset {
  id: string;
  projectId: string;
  itemId: string | null;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  type: AssetType;
  url: string;
  thumbnailUrl: string | null;
  description: string | null;
  tags: string | null;
  uploadedById: string;
  uploadedBy?: Pick<User, "id" | "name" | "avatar"> | null;
  createdAt: string;
  item?: Pick<Item, "id" | "name"> | null;
}

export interface Performer {
  id: string;
  workspaceId: string;
  name: string;
  type: PerformerType;
  email: string | null;
  phone: string | null;
  representative: string | null;
  representativeEmail: string | null;
  status: string;
  bio: string | null;
  avatarUrl: string | null;
  location: string | null;
  tags: string | null;
  createdAt: string;
  _count?: { rights: number; items: number; approvals: number };
}

export interface ApprovalRequest {
  id: string;
  projectId: string;
  itemId: string | null;
  performerId: string | null;
  requesterId: string;
  reviewerId: string | null;
  title: string;
  description: string | null;
  status: ApprovalStatus;
  usageType: UsageType;
  territory: string | null;
  usagePeriodStart: string | null;
  usagePeriodEnd: string | null;
  media: string | null;
  conditions: string | null;
  reviewerNotes: string | null;
  createdAt: string;
  decidedAt: string | null;
  dueDate: string | null;
  project?: Pick<Project, "id" | "name" | "code"> | null;
  item?: Pick<Item, "id" | "name"> | null;
  performer?: Pick<Performer, "id" | "name" | "type" | "avatarUrl"> | null;
  requester?: Pick<User, "id" | "name" | "avatar"> | null;
  reviewer?: Pick<User, "id" | "name" | "avatar"> | null;
}

export interface RightsRecord {
  id: string;
  approvalRequestId: string | null;
  performerId: string;
  usageType: UsageType;
  territory: string | null;
  usagePeriodStart: string | null;
  usagePeriodEnd: string | null;
  media: string | null;
  status: ApprovalStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  performer?: Pick<Performer, "id" | "name" | "type" | "avatarUrl"> | null;
  approvalRequest?: Pick<ApprovalRequest, "id" | "title"> | null;
}

export interface ActivityLog {
  id: string;
  workspaceId: string | null;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  entityName: string | null;
  metadata: string | null;
  createdAt: string;
  user?: Pick<User, "id" | "name" | "avatar"> | null;
}

export interface Comment {
  id: string;
  userId: string;
  entityType: string;
  entityId: string;
  content: string;
  createdAt: string;
  user?: Pick<User, "id" | "name" | "avatar"> | null;
}

export interface DashboardStats {
  projects: { total: number; byStatus: Record<string, number> };
  items: { total: number; byStatus: Record<string, number> };
  approvals: { total: number; pending: number; approved: number; rejected: number; revision: number };
  assets: { total: number; byType: Record<string, number>; totalSize: number };
  performers: { total: number; active: number; pending: number };
  recentActivity: ActivityLog[];
  pendingApprovals: ApprovalRequest[];
}
