import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import type { Role } from "./constants";

// ---------------------------------------------------------------------------
// Password hashing (simple salted SHA-256 — adequate for a demo app on SQLite)
// ---------------------------------------------------------------------------

const SALT = "mpam::salt::v1";

export function hashPassword(password: string): string {
  return createHmac("sha256", SALT).update(password).digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  const computed = hashPassword(password);
  try {
    return timingSafeEqual(Buffer.from(computed, "hex"), Buffer.from(hash, "hex"));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Session tokens — HMAC-signed payload { uid, role, exp }
// ---------------------------------------------------------------------------

const SESSION_SECRET = process.env.SESSION_SECRET || "mpam-dev-secret-change-me";
const COOKIE_NAME = "mpam_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface SessionPayload {
  uid: string;
  role: Role;
  exp: number;
}

function sign(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verify(token: string): SessionPayload | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as SessionPayload;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createSession(uid: string, role: Role): Promise<void> {
  const payload: SessionPayload = { uid, role, exp: Date.now() + SESSION_TTL_MS };
  const token = sign(payload);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verify(token);
}

export type SafeUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar: string | null;
  title: string | null;
  phone: string | null;
  active: boolean;
};

export async function getCurrentUser(): Promise<SafeUser | null> {
  const payload = await getSessionPayload();
  if (!payload) return null;
  const user = await db.user.findUnique({
    where: { id: payload.uid },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatar: true,
      title: true,
      phone: true,
      active: true,
    },
  });
  if (!user || !user.active) return null;
  return user;
}

export function toSafeUser(u: {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar: string | null;
  title: string | null;
  phone: string | null;
  active: boolean;
}): SafeUser {
  return u;
}
