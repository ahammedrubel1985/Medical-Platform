import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, bannersTable } from "@workspace/db";
import { getActor, writeAudit } from "../lib/admin";

const router: IRouter = Router();

function serialize(b: typeof bannersTable.$inferSelect) {
  return { ...b, createdAt: b.createdAt.toISOString() };
}

router.get("/banners", async (req, res): Promise<void> => {
  const position = req.query.position as string | undefined;
  const wantAll = req.query.all === "true";

  let rows = await db.select().from(bannersTable).orderBy(asc(bannersTable.displayOrder));

  // `all` (inactive included) is an admin-only view.
  if (wantAll) {
    const actor = await getActor(req.headers.authorization);
    if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  } else {
    rows = rows.filter(b => b.isActive);
  }
  if (position) rows = rows.filter(b => b.position === position);
  res.json(rows.map(serialize));
});

router.post("/banners", async (req, res): Promise<void> => {
  const actor = await getActor(req.headers.authorization);
  if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const { title, imageUrl, linkUrl, description, position, size, displayOrder, isActive = true } = req.body;
  if (!title) { res.status(400).json({ error: "Title required" }); return; }
  const [banner] = await db.insert(bannersTable).values({
    title, imageUrl, linkUrl, description: description ?? null,
    position: position ?? "homepage_top", size: size ?? "medium",
    displayOrder: typeof displayOrder === "number" ? displayOrder : 0, isActive,
  }).returning();
  await writeAudit(actor, "create", "banner", banner.id, title);
  res.status(201).json(serialize(banner));
});

router.patch("/banners/:id", async (req, res): Promise<void> => {
  const actor = await getActor(req.headers.authorization);
  if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const { title, imageUrl, linkUrl, description, position, size, displayOrder, isActive } = req.body;
  const updates: Record<string, unknown> = {};
  if (title !== undefined) updates.title = title;
  if (imageUrl !== undefined) updates.imageUrl = imageUrl;
  if (linkUrl !== undefined) updates.linkUrl = linkUrl;
  if (description !== undefined) updates.description = description;
  if (position !== undefined) updates.position = position;
  if (size !== undefined) updates.size = size;
  if (displayOrder !== undefined) updates.displayOrder = displayOrder;
  if (isActive !== undefined) updates.isActive = isActive;
  const [banner] = await db.update(bannersTable).set(updates).where(eq(bannersTable.id, id)).returning();
  if (!banner) { res.status(404).json({ error: "Not found" }); return; }
  await writeAudit(actor, "update", "banner", id);
  res.json(serialize(banner));
});

router.delete("/banners/:id", async (req, res): Promise<void> => {
  const actor = await getActor(req.headers.authorization);
  if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  await db.delete(bannersTable).where(eq(bannersTable.id, id));
  await writeAudit(actor, "delete", "banner", id);
  res.sendStatus(204);
});

export default router;
