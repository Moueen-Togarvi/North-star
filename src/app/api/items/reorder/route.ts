import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok, badRequest, unauthorized, hasPermission } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/items/reorder
// body: { items: { id: string, sortOrder: number }[] }
// Updates the sortOrder of multiple items in a single batch (used for
// intra-column kanban reordering).
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user.role, "workflow:manage")) return badRequest("Not permitted");

  const body = (await req.json()) as { items: { id: string; sortOrder: number }[] };

  if (!body.items?.length) return badRequest("items array is required");

  // Use a transaction to update all sort orders atomically.
  await db.$transaction(
    body.items.map((it) =>
      db.item.update({
        where: { id: it.id },
        data: { sortOrder: it.sortOrder },
        select: { id: true },
      })
    )
  );

  return ok({ reordered: body.items.length });
}
