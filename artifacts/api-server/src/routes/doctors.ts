import { Router, type IRouter } from "express";
import { eq, ilike, and, or, sql } from "drizzle-orm";
import { db, doctorsTable, usersTable, departmentsTable, specialtiesTable, locationsTable, subscriptionsTable } from "@workspace/db";

const router: IRouter = Router();

function calcSubscriptionFee(years: number): number {
  if (years <= 3) return 0;
  if (years <= 6) return 500;
  return 1000;
}

async function enrichDoctor(doc: typeof doctorsTable.$inferSelect) {
  const [dept] = doc.departmentId ? await db.select().from(departmentsTable).where(eq(departmentsTable.id, doc.departmentId)) : [null];
  const [spec] = doc.specialtyId ? await db.select().from(specialtiesTable).where(eq(specialtiesTable.id, doc.specialtyId)) : [null];
  const [loc] = doc.locationId ? await db.select().from(locationsTable).where(eq(locationsTable.id, doc.locationId)) : [null];
  return {
    ...doc,
    departmentName: dept?.name ?? null,
    specialtyName: spec?.name ?? null,
    locationName: loc?.name ?? null,
    createdAt: doc.createdAt.toISOString(),
  };
}

// Public: list approved doctors
router.get("/doctors", async (req, res): Promise<void> => {
  const { search, departmentId, specialtyId, locationId, featured, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(doctorsTable.approvalStatus, "approved")];
  if (departmentId) conditions.push(eq(doctorsTable.departmentId, parseInt(departmentId)));
  if (specialtyId) conditions.push(eq(doctorsTable.specialtyId, parseInt(specialtyId)));
  if (locationId) conditions.push(eq(doctorsTable.locationId, parseInt(locationId)));
  if (featured === "true") conditions.push(eq(doctorsTable.isFeatured, true));

  let query = db.select().from(doctorsTable).where(and(...conditions));
  if (search) {
    const results = await db.select().from(doctorsTable).where(
      and(eq(doctorsTable.approvalStatus, "approved"), ilike(doctorsTable.name, `%${search}%`))
    );
    const enriched = await Promise.all(results.slice(offset, offset + limitNum).map(enrichDoctor));
    res.json({ doctors: enriched, total: results.length, page: pageNum, limit: limitNum });
    return;
  }

  const allDocs = await query;
  const enriched = await Promise.all(allDocs.slice(offset, offset + limitNum).map(enrichDoctor));
  res.json({ doctors: enriched, total: allDocs.length, page: pageNum, limit: limitNum });
});

// Register doctor
router.post("/doctors", async (req, res): Promise<void> => {
  const { name, email, password, degree, bmdcNumber, bmdcValidityYears, phone, photoUrl,
    departmentId, specialtyId, locationId, experience, chamberAddress, visitingTime,
    consultationFee, about, services, education } = req.body;

  if (!name || !email || !password || !degree || !bmdcNumber || !bmdcValidityYears) {
    res.status(400).json({ error: "Required fields missing" });
    return;
  }

  const fee = calcSubscriptionFee(parseInt(bmdcValidityYears));
  const [user] = await db.insert(usersTable).values({ email, password, name, role: "doctor" }).returning();
  const [doc] = await db.insert(doctorsTable).values({
    userId: user.id, name, email, phone, photoUrl, degree, bmdcNumber,
    bmdcValidityYears: parseInt(bmdcValidityYears), subscriptionFee: fee,
    departmentId: departmentId ? parseInt(departmentId) : null,
    specialtyId: specialtyId ? parseInt(specialtyId) : null,
    locationId: locationId ? parseInt(locationId) : null,
    experience: experience ? parseInt(experience) : null,
    chamberAddress, visitingTime,
    consultationFee: consultationFee ? parseInt(consultationFee) : null,
    about, services, education, approvalStatus: "pending",
  }).returning();

  await db.update(usersTable).set({ doctorId: doc.id }).where(eq(usersTable.id, user.id));
  await db.insert(subscriptionsTable).values({
    doctorId: doc.id, bmdcValidityYears: parseInt(bmdcValidityYears),
    fee, paymentStatus: fee === 0 ? "free" : "unpaid", status: "inactive",
  });

  const enriched = await enrichDoctor(doc);
  res.status(201).json(enriched);
});

// Get doctor by ID (public)
router.get("/doctors/me/profile", async (req, res): Promise<void> => {
  const auth = req.headers.authorization;
  if (!auth) { res.status(401).json({ error: "Not authenticated" }); return; }
  try {
    const decoded = Buffer.from(auth.replace("Bearer ", ""), "base64").toString();
    const [userId] = decoded.split(":");
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(userId)));
    if (!user?.doctorId) { res.status(404).json({ error: "Doctor not found" }); return; }
    const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, user.doctorId));
    if (!doc) { res.status(404).json({ error: "Doctor not found" }); return; }
    res.json(await enrichDoctor(doc));
  } catch { res.status(401).json({ error: "Invalid token" }); }
});

router.get("/doctors/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Doctor not found" }); return; }
  res.json(await enrichDoctor(doc));
});

// Update doctor
router.patch("/doctors/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const updates: Record<string, unknown> = {};
  const fields = ["name","phone","photoUrl","degree","experience","chamberAddress","visitingTime","consultationFee","about","services","education","isFeatured","approvalStatus","departmentId","specialtyId","locationId"];
  fields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
  const [doc] = await db.update(doctorsTable).set(updates).where(eq(doctorsTable.id, id)).returning();
  if (!doc) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichDoctor(doc));
});

// Approve doctor
router.post("/doctors/:id/approve", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [doc] = await db.update(doctorsTable).set({ approvalStatus: "approved" }).where(eq(doctorsTable.id, id)).returning();
  if (!doc) { res.status(404).json({ error: "Not found" }); return; }
  await db.update(subscriptionsTable).set({ status: "active" }).where(eq(subscriptionsTable.doctorId, id));
  res.json(await enrichDoctor(doc));
});

// Reject doctor
router.post("/doctors/:id/reject", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [doc] = await db.update(doctorsTable).set({ approvalStatus: "rejected" }).where(eq(doctorsTable.id, id)).returning();
  if (!doc) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichDoctor(doc));
});

// Feature doctor
router.post("/doctors/:id/feature", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const { isFeatured } = req.body;
  const [doc] = await db.update(doctorsTable).set({ isFeatured }).where(eq(doctorsTable.id, id)).returning();
  if (!doc) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichDoctor(doc));
});

export default router;
