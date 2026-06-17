import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, prescriptionsTable, prescriptionItemsTable, doctorsTable, usersTable } from "@workspace/db";

const router: IRouter = Router();

function makeReferenceNo(id: number, createdAt: Date): string {
  return `RX-${createdAt.getFullYear()}-${String(id).padStart(6, "0")}`;
}

// Resolve the doctor profile id from a simple base64(userId:role:ts) token.
// Assistants share their doctor's id (users.doctorId), so they are scoped too.
async function getDoctorId(auth: string | undefined): Promise<number | null> {
  if (!auth) return null;
  try {
    const decoded = Buffer.from(auth.replace("Bearer ", ""), "base64").toString();
    const [userId] = decoded.split(":");
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(userId)));
    return user?.doctorId ?? null;
  } catch { return null; }
}

router.get("/prescriptions", async (req, res): Promise<void> => {
  // List returns full prescription payloads (patient PHI) — scope to the caller's
  // own doctor id (assistants share it). Any ?doctorId query is ignored.
  const authDoctorId = await getDoctorId(req.headers.authorization);
  if (!authDoctorId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const { patientPhone, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);
  const offset = (pageNum - 1) * limitNum;

  let all = await db.select().from(prescriptionsTable);
  all = all.filter(p => p.doctorId === authDoctorId);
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
  // Prescriptions contain patient PHI: the author is always the authenticated
  // doctor (assistants share their doctor's id). The body doctorId is ignored.
  const authDoctorId = await getDoctorId(req.headers.authorization);
  if (!authDoctorId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const { appointmentId, patientName, patientPhone, patientAge, patientGender, diagnosis, notes, items, status } = req.body;
  if (!patientName) { res.status(400).json({ error: "Required fields missing" }); return; }

  const { patientWeight, patientHeight, chiefComplaint, vitals, examination, investigations, advice, followUpDate } = req.body;
  const resolvedStatus = status === "draft" ? "draft" : "final";
  const [presc] = await db.insert(prescriptionsTable).values({
    doctorId: authDoctorId, appointmentId: appointmentId ? parseInt(appointmentId) : null,
    status: resolvedStatus,
    patientName, patientPhone, patientAge: patientAge ? parseInt(patientAge) : null,
    patientGender, patientWeight: patientWeight ?? null, patientHeight: patientHeight ?? null,
    chiefComplaint: chiefComplaint ?? null, vitals: vitals ?? null, examination: examination ?? null,
    diagnosis, investigations: investigations ?? null, advice: advice ?? null,
    followUpDate: followUpDate ?? null, notes,
  }).returning();

  let finalPresc = presc;
  if (resolvedStatus === "final") {
    const referenceNo = makeReferenceNo(presc.id, presc.createdAt);
    [finalPresc] = await db.update(prescriptionsTable).set({ referenceNo })
      .where(eq(prescriptionsTable.id, presc.id)).returning();
  }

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

  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, authDoctorId));
  res.status(201).json({ ...finalPresc, doctorName: doc?.name ?? null, items: insertedItems, createdAt: finalPresc.createdAt.toISOString() });
});

// Public verification by reference number — must precede /prescriptions/:id
router.get("/prescriptions/verify/:ref", async (req, res): Promise<void> => {
  const ref = Array.isArray(req.params.ref) ? req.params.ref[0] : req.params.ref;
  const [presc] = await db.select().from(prescriptionsTable).where(eq(prescriptionsTable.referenceNo, ref));
  if (!presc || presc.status !== "final") {
    res.json({ valid: false, referenceNo: ref, doctorName: null, patientName: null, status: null, createdAt: null });
    return;
  }
  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, presc.doctorId));
  res.json({
    valid: true,
    referenceNo: presc.referenceNo,
    doctorName: doc?.name ?? null,
    patientName: presc.patientName,
    status: presc.status,
    createdAt: presc.createdAt.toISOString(),
  });
});

router.get("/prescriptions/:id", async (req, res): Promise<void> => {
  // Full prescription payload contains patient PHI — scope reads to the owning
  // doctor (assistants share the doctor's id). Public access uses /verify/:ref.
  const doctorId = await getDoctorId(req.headers.authorization);
  if (!doctorId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [presc] = await db.select().from(prescriptionsTable).where(eq(prescriptionsTable.id, id));
  if (!presc) { res.status(404).json({ error: "Not found" }); return; }
  if (presc.doctorId !== doctorId) { res.status(403).json({ error: "Forbidden" }); return; }
  const items = await db.select().from(prescriptionItemsTable).where(eq(prescriptionItemsTable.prescriptionId, id));
  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, presc.doctorId));
  res.json({ ...presc, doctorName: doc?.name ?? null, items, createdAt: presc.createdAt.toISOString() });
});

router.put("/prescriptions/:id", async (req, res): Promise<void> => {
  const doctorId = await getDoctorId(req.headers.authorization);
  if (!doctorId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [existing] = await db.select().from(prescriptionsTable).where(eq(prescriptionsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  if (existing.doctorId !== doctorId) { res.status(403).json({ error: "Forbidden" }); return; }

  const { appointmentId, patientName, patientPhone, patientAge, patientGender, diagnosis, notes, items, status } = req.body;
  const { patientWeight, patientHeight, chiefComplaint, vitals, examination, investigations, advice, followUpDate } = req.body;
  const resolvedStatus = status === "draft" ? "draft" : "final";

  const updates: Record<string, unknown> = {
    appointmentId: appointmentId ? parseInt(appointmentId) : existing.appointmentId,
    status: resolvedStatus,
    patientName: patientName ?? existing.patientName,
    patientPhone: patientPhone ?? null,
    patientAge: patientAge ? parseInt(patientAge) : null,
    patientGender: patientGender ?? null,
    patientWeight: patientWeight ?? null, patientHeight: patientHeight ?? null,
    chiefComplaint: chiefComplaint ?? null, vitals: vitals ?? null, examination: examination ?? null,
    diagnosis: diagnosis ?? null, investigations: investigations ?? null, advice: advice ?? null,
    followUpDate: followUpDate ?? null, notes: notes ?? null,
  };
  // Assign a reference number when finalizing for the first time
  if (resolvedStatus === "final" && !existing.referenceNo) {
    updates.referenceNo = makeReferenceNo(existing.id, existing.createdAt);
  }

  const [presc] = await db.update(prescriptionsTable).set(updates).where(eq(prescriptionsTable.id, id)).returning();

  await db.delete(prescriptionItemsTable).where(eq(prescriptionItemsTable.prescriptionId, id));
  const insertedItems = [];
  if (Array.isArray(items)) {
    for (const item of items) {
      const [inserted] = await db.insert(prescriptionItemsTable).values({
        prescriptionId: id, medicineId: item.medicineId ?? null,
        medicineName: item.medicineName, genericName: item.genericName ?? null,
        strength: item.strength ?? null, dosageForm: item.dosageForm ?? null,
        dose: item.dose ?? null, duration: item.duration ?? null,
        mealTiming: item.mealTiming ?? null, instruction: item.instruction ?? null,
      }).returning();
      insertedItems.push(inserted);
    }
  }

  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, presc.doctorId));
  res.json({ ...presc, doctorName: doc?.name ?? null, items: insertedItems, createdAt: presc.createdAt.toISOString() });
});

export default router;
