import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, advertisementsTable } from "@workspace/db";
import { getActor, writeAudit } from "../lib/admin";

const router: IRouter = Router();

function serialize(a: typeof advertisementsTable.$inferSelect) {
  return { ...a, createdAt: a.createdAt.toISOString(), updatedAt: undefined };
}

function inWindow(a: typeof advertisementsTable.$inferSelect): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (a.startDate && a.startDate > today) return false;
  if (a.endDate && a.endDate < today) return false;
  return true;
}

// Public — active, in-window ads, optionally filtered by location.
router.get("/advertisements", async (req, res): Promise<void> => {
  const location = req.query.location as string | undefined;
  let ads = await db.select().from(advertisementsTable).where(eq(advertisementsTable.isActive, true));
  ads = ads.filter(inWindow);
  if (location) ads = ads.filter(a => a.location === location);
  ads.sort((a, b) => b.priority - a.priority);
  res.json(ads.map(serialize));
});

// Admin — all ads.
router.get("/admin/advertisements", async (req, res): Promise<void> => {
  const actor = await getActor(req.headers.authorization);
  if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const ads = await db.select().from(advertisementsTable).orderBy(desc(advertisementsTable.priority));
  res.json(ads.map(serialize));
});

router.post("/admin/advertisements", async (req, res): Promise<void> => {
  const actor = await getActor(req.headers.authorization);
  if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const { title, imageUrl, linkUrl, location, priority, startDate, endDate, isActive = true } = req.body;
  if (!title || !imageUrl) { res.status(400).json({ error: "Title and image required" }); return; }
  const [ad] = await db.insert(advertisementsTable).values({
    title, imageUrl, linkUrl: linkUrl ?? null,
    location: location ?? "homepage_middle",
    priority: typeof priority === "number" ? priority : 0,
    startDate: startDate ?? null, endDate: endDate ?? null, isActive,
  }).returning();
  await writeAudit(actor, "create", "advertisement", ad.id, title);
  res.status(201).json(serialize(ad));
});

router.patch("/admin/advertisements/:id", async (req, res): Promise<void> => {
  const actor = await getActor(req.headers.authorization);
  if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const { title, imageUrl, linkUrl, location, priority, startDate, endDate, isActive } = req.body;
  const updates: Record<string, unknown> = {};
  if (title !== undefined) updates.title = title;
  if (imageUrl !== undefined) updates.imageUrl = imageUrl;
  if (linkUrl !== undefined) updates.linkUrl = linkUrl;
  if (location !== undefined) updates.location = location;
  if (priority !== undefined) updates.priority = priority;
  if (startDate !== undefined) updates.startDate = startDate;
  if (endDate !== undefined) updates.endDate = endDate;
  if (isActive !== undefined) updates.isActive = isActive;
  const [ad] = await db.update(advertisementsTable).set(updates).where(eq(advertisementsTable.id, id)).returning();
  if (!ad) { res.status(404).json({ error: "Not found" }); return; }
  await writeAudit(actor, "update", "advertisement", id);
  res.json(serialize(ad));
});

router.delete("/admin/advertisements/:id", async (req, res): Promise<void> => {
  const actor = await getActor(req.headers.authorization);
  if (actor.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  await db.delete(advertisementsTable).where(eq(advertisementsTable.id, id));
  await writeAudit(actor, "delete", "advertisement", id);
  res.sendStatus(204);
});

export default router;
