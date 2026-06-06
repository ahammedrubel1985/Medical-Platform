import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, prescriptionsTable, prescriptionItemsTable, doctorsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/prescriptions", async (req, res): Promise<void> => {
  const { doctorId, patientPhone, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);
  const offset = (pageNum - 1) * limitNum;

  let all = await db.select().from(prescriptionsTable);
  if (doctorId) all = all.filter(p => p.doctorId === parseInt(doctorId));
  if (patientPhone) all = all.filter(p => p.patientPhone === patientPhone);
  all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const paged = all.slice(offset, offset + limitNum);
  const enriched = await Promise.all(paged.map(async (p) => {
    const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, p.doctorId));
    const items = await db.select().from(prescriptionItemsTable).where(eq(prescriptionItemsTable.prescriptionId, p.id));
    return { ...p, doctorName: doc?.name ?? null, items, createdAt: p.createdAt.toISOString() };
  }));

  res.json(enriched);
});

router.post("/prescriptions", async (req, res): Promise<void> => {
  const { doctorId, appointmentId, patientName, patientPhone, patientAge, patientGender, diagnosis, notes, items } = req.body;
  if (!doctorId || !patientName) { res.status(400).json({ error: "Required fields missing" }); return; }

  const { patientWeight, patientHeight, chiefComplaint, vitals, examination, investigations, advice, followUpDate } = req.body;
  const [presc] = await db.insert(prescriptionsTable).values({
    doctorId: parseInt(doctorId), appointmentId: appointmentId ? parseInt(appointmentId) : null,
    patientName, patientPhone, patientAge: patientAge ? parseInt(patientAge) : null,
    patientGender, patientWeight: patientWeight ?? null, patientHeight: patientHeight ?? null,
    chiefComplaint: chiefComplaint ?? null, vitals: vitals ?? null, examination: examination ?? null,
    diagnosis, investigations: investigations ?? null, advice: advice ?? null,
    followUpDate: followUpDate ?? null, notes,
  }).returning();

  const insertedItems = [];
  if (Array.isArray(items)) {
    for (const item of items) {
      const [inserted] = await db.insert(prescriptionItemsTable).values({
        prescriptionId: presc.id, medicineId: item.medicineId ?? null,
        medicineName: item.medicineName, genericName: item.genericName ?? null,
        strength: item.strength ?? null, dosageForm: item.dosageForm ?? null,
        dose: item.dose ?? null, duration: item.duration ?? null,
        mealTiming: item.mealTiming ?? null, instruction: item.instruction ?? null,
      }).returning();
      insertedItems.push(inserted);
    }
  }

  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, parseInt(doctorId)));
  res.status(201).json({ ...presc, doctorName: doc?.name ?? null, items: insertedItems, createdAt: presc.createdAt.toISOString() });
});

router.get("/prescriptions/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [presc] = await db.select().from(prescriptionsTable).where(eq(prescriptionsTable.id, id));
  if (!presc) { res.status(404).json({ error: "Not found" }); return; }
  const items = await db.select().from(prescriptionItemsTable).where(eq(prescriptionItemsTable.prescriptionId, id));
  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, presc.doctorId));
  res.json({ ...presc, doctorName: doc?.name ?? null, items, createdAt: presc.createdAt.toISOString() });
});

export default router;
