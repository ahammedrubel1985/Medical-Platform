import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, subscriptionsTable, doctorsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/subscriptions", async (req, res): Promise<void> => {
  const { status, doctorId } = req.query as Record<string, string>;
  let all = await db.select().from(subscriptionsTable);
  if (status) all = all.filter(s => s.status === status || s.paymentStatus === status);
  if (doctorId) all = all.filter(s => s.doctorId === parseInt(doctorId));

  const enriched = await Promise.all(all.map(async (s) => {
    const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, s.doctorId));
    return { ...s, doctorName: doc?.name ?? null };
  }));
  res.json(enriched);
});

router.patch("/subscriptions/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const { paymentStatus, status, startDate, endDate } = req.body;
  const updates: Record<string, unknown> = {};
  if (paymentStatus !== undefined) updates.paymentStatus = paymentStatus;
  if (status !== undefined) updates.status = status;
  if (startDate !== undefined) updates.startDate = startDate;
  if (endDate !== undefined) updates.endDate = endDate;
  const [sub] = await db.update(subscriptionsTable).set(updates).where(eq(subscriptionsTable.id, id)).returning();
  if (!sub) { res.status(404).json({ error: "Not found" }); return; }
  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, sub.doctorId));
  res.json({ ...sub, doctorName: doc?.name ?? null });
});

export default router;
