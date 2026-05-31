import { Router, type IRouter } from "express";
import { ilike, or } from "drizzle-orm";
import { db, medicinesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/medicines", async (req, res): Promise<void> => {
  const { q, limit = "20" } = req.query as Record<string, string>;
  const limitNum = Math.min(parseInt(limit), 50);

  if (!q || q.length < 1) {
    const all = await db.select().from(medicinesTable);
    res.json(all.slice(0, limitNum));
    return;
  }

  const results = await db.select().from(medicinesTable).where(
    or(ilike(medicinesTable.brandName, `%${q}%`), ilike(medicinesTable.genericName, `%${q}%`))
  );
  res.json(results.slice(0, limitNum));
});

router.post("/medicines", async (req, res): Promise<void> => {
  const { brandName, genericName, strength, dosageForm, manufacturer } = req.body;
  if (!brandName) { res.status(400).json({ error: "Brand name required" }); return; }
  const [med] = await db.insert(medicinesTable).values({ brandName, genericName, strength, dosageForm, manufacturer }).returning();
  res.status(201).json(med);
});

export default router;
