import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, created, logActivity, hasPermission, qs } from "@/lib/api";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { AssetType } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "upload");

function assetTypeFromMime(mime: string): AssetType {
  if (mime.startsWith("image/")) return "IMAGE";
  if (mime.startsWith("video/")) return "VIDEO";
  if (mime.startsWith("audio/")) return "AUDIO";
  if (mime === "application/pdf" || mime.includes("document") || mime.includes("sheet") || mime.includes("text")) return "DOCUMENT";
  return "OTHER";
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const projectId = qs(req, "projectId");
  const type = qs(req, "type");
  const q = qs(req, "q");

  const assets = await db.asset.findMany({
    where: {
      ...(projectId ? { projectId } : {}),
      ...(type ? { type: type as AssetType } : {}),
      ...(q ? { name: { contains: q } } : {}),
    },
    include: {
      uploadedBy: { select: { id: true, name: true, avatar: true } },
      item: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return ok(assets);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "assets:upload")) return badRequest("Not permitted to upload");

  const form = await req.formData();
  const file = form.get("file") as File | null;
  const projectId = form.get("projectId") as string | null;
  const itemId = (form.get("itemId") as string | null) || null;
  const description = (form.get("description") as string | null) || null;
  const tags = (form.get("tags") as string | null) || null;
  const name = (form.get("name") as string | null) || file?.name;

  if (!file || !projectId) return badRequest("file and projectId are required");

  const project = await db.project.findUnique({ where: { id: projectId }, select: { id: true, workspaceId: true } });
  if (!project) return badRequest("Project not found");

  // Persist file
  if (!existsSync(UPLOAD_DIR)) await mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.name) || "";
  const storedName = `${randomUUID()}${ext}`;
  const storedPath = path.join(UPLOAD_DIR, storedName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(storedPath, buffer);

  const type = assetTypeFromMime(file.type);
  const relativePath = `/api/assets/file/${storedName}`;

  const asset = await db.asset.create({
    data: {
      projectId,
      itemId,
      name: name!,
      originalName: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      type,
      url: relativePath,
      thumbnailUrl: type === "IMAGE" ? relativePath : null,
      storagePath: storedName,
      description,
      tags,
      uploadedById: user.id,
    },
    include: {
      uploadedBy: { select: { id: true, name: true, avatar: true } },
      item: { select: { id: true, name: true } },
    },
  });

  await logActivity({
    userId: user.id,
    workspaceId: project.workspaceId,
    action: "asset.upload",
    entityType: "asset",
    entityId: asset.id,
    entityName: asset.name,
    metadata: { size: file.size, type },
  });

  return created(asset);
}
