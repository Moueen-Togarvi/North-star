import { NextResponse } from "next/server";
import type { Role, Permission } from "./constants";
import { hasPermission } from "./constants";
import { getCurrentUser, toSafeUser, type SafeUser } from "./auth";
import { db } from "./db";

// Re-exports so API routes can import everything from "@/lib/api".
export { hasPermission } from "./constants";
export { toSafeUser } from "./auth";

export type ApiHandler<T = unknown> = (
  req: Request,
  ctx: { user: SafeUser; params: Record<string, string> }
) => Promise<NextResponse<T>> | NextResponse<T>;

// ---------------------------------------------------------------------------
// Response helpers
// ---------------------------------------------------------------------------

export function ok<T>(data: T, init?: ResponseInit): NextResponse<T> {
  return NextResponse.json(data, init);
}

export function created<T>(data: T): NextResponse<T> {
  return NextResponse.json(data, { status: 201 });
}

export function badRequest(message = "Bad request"): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function unauthorized(message = "Unauthorized"): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = "Forbidden"): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function notFound(message = "Not found"): NextResponse {
  return NextResponse.json({ error: message }, { status: 404 });
}

// ---------------------------------------------------------------------------
// Auth guards
// ---------------------------------------------------------------------------

export async function requireUser(): Promise<SafeUser | null> {
  const user = await getCurrentUser();
  return user;
}

export function requirePermission(role: Role, perm: Permission): boolean {
  return hasPermission(role, perm);
}

// ---------------------------------------------------------------------------
// Activity logging
// ---------------------------------------------------------------------------

export async function logActivity(params: {
  userId: string;
  workspaceId?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  entityName?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.activityLog.create({
      data: {
        userId: params.userId,
        workspaceId: params.workspaceId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        entityName: params.entityName ?? null,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
  } catch (e) {
    // activity logging must never break the request
    console.error("logActivity failed", e);
  }
}

// ---------------------------------------------------------------------------
// Misc helpers
// ---------------------------------------------------------------------------

export function parseBody<T = unknown>(req: Request): Promise<T> {
  return req.json() as Promise<T>;
}

export function qs(req: Request, key: string): string | undefined {
  const url = new URL(req.url);
  return url.searchParams.get(key) ?? undefined;
}

export function qsArray(req: Request, key: string): string[] {
  const url = new URL(req.url);
  const val = url.searchParams.getAll(key);
  return val.length ? val : [];
}
