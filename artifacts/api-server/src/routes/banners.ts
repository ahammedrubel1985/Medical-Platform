import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, bannersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/banners", async (_req, res): Promise<void> => {
  const banners = await db.select().from(bannersTable).where(eq(bannersTable.isActive, true));
  res.json(banners.map(b => ({ ...b, createdAt: b.createdAt.toISOString() })));
});

router.post("/banners", async (req, res): Promise<void> => {
  const { title, imageUrl, linkUrl, position, isActive = true } = req.body;
  if (!title) { res.status(400).json({ error: "Title required" }); return; }
  const [banner] = await db.insert(bannersTable).values({ title, imageUrl, linkUrl, position, isActive }).returning();
  res.status(201).json({ ...banner, createdAt: banner.createdAt.toISOString() });
});

router.patch("/banners/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const { title, imageUrl, linkUrl, position, isActive } = req.body;
  const updates: Record<string, unknown> = {};
  if (title !== undefined) updates.title = title;
  if (imageUrl !== undefined) updates.imageUrl = imageUrl;
  if (linkUrl !== undefined) updates.linkUrl = linkUrl;
  if (position !== undefined) updates.position = position;
  if (isActive !== undefined) updates.isActive = isActive;
  const [banner] = await db.update(bannersTable).set(updates).where(eq(bannersTable.id, id)).returning();
  if (!banner) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...banner, createdAt: banner.createdAt.toISOString() });
});

router.delete("/banners/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  await db.delete(bannersTable).where(eq(bannersTable.id, id));
  res.sendStatus(204);
});

export default router;
