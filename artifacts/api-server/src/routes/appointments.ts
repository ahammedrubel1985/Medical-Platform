import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, appointmentsTable, queueEntriesTable, doctorsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/appointments", async (req, res): Promise<void> => {
  const { doctorId, date, status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);
  const offset = (pageNum - 1) * limitNum;

  let all = await db.select().from(appointmentsTable);
  if (doctorId) all = all.filter(a => a.doctorId === parseInt(doctorId));
  if (date) all = all.filter(a => a.appointmentDate === date);
  if (status) all = all.filter(a => a.status === status);

  // Sort by createdAt desc
  all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const enriched = await Promise.all(all.slice(offset, offset + limitNum).map(async (appt) => {
    const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, appt.doctorId));
    return { ...appt, doctorName: doc?.name ?? null, createdAt: appt.createdAt.toISOString() };
  }));

  res.json({ appointments: enriched, total: all.length, page: pageNum, limit: limitNum });
});

router.post("/appointments", async (req, res): Promise<void> => {
  const { doctorId, patientName, patientPhone, patientAge, patientGender, complaint, appointmentDate, appointmentTime } = req.body;
  if (!doctorId || !patientName || !patientPhone || !appointmentDate) {
    res.status(400).json({ error: "Required fields missing" });
    return;
  }

  // Generate serial number for this doctor+date
  const existing = await db.select().from(appointmentsTable)
    .where(and(eq(appointmentsTable.doctorId, parseInt(doctorId)), eq(appointmentsTable.appointmentDate, appointmentDate)));
  const serialNo = existing.length + 1;

  const [appt] = await db.insert(appointmentsTable).values({
    doctorId: parseInt(doctorId), patientName, patientPhone,
    patientAge: patientAge ? parseInt(patientAge) : null,
    patientGender, complaint, appointmentDate, appointmentTime, serialNo, status: "pending",
  }).returning();

  // Auto-add to queue if appointment is today
  const today = new Date().toISOString().split("T")[0];
  if (appointmentDate === today) {
    const queueExisting = await db.select().from(queueEntriesTable)
      .where(and(eq(queueEntriesTable.doctorId, parseInt(doctorId)), eq(queueEntriesTable.queueDate, today)));
    await db.insert(queueEntriesTable).values({
      doctorId: parseInt(doctorId), appointmentId: appt.id, patientName, patientPhone,
      serialNo: queueExisting.length + 1, status: "waiting", queueDate: today,
    });
  }

  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, parseInt(doctorId)));
  res.status(201).json({ ...appt, doctorName: doc?.name ?? null, createdAt: appt.createdAt.toISOString() });
});

router.get("/appointments/track", async (req, res): Promise<void> => {
  const { phone, doctorId } = req.query as Record<string, string>;
  if (!phone) { res.status(400).json({ error: "Phone required" }); return; }

  let appts = await db.select().from(appointmentsTable).where(eq(appointmentsTable.patientPhone, phone));
  if (doctorId) appts = appts.filter(a => a.doctorId === parseInt(doctorId));

  const result = await Promise.all(appts.map(async (appt) => {
    const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, appt.doctorId));
    const serving = await db.select().from(queueEntriesTable)
      .where(and(eq(queueEntriesTable.doctorId, appt.doctorId), eq(queueEntriesTable.status, "serving")));
    const waiting = await db.select().from(queueEntriesTable)
      .where(and(eq(queueEntriesTable.doctorId, appt.doctorId), eq(queueEntriesTable.status, "waiting"), eq(queueEntriesTable.queueDate, appt.appointmentDate)));
    const currentSerial = serving[0]?.serialNo ?? null;
    const myQueue = waiting.find(w => w.appointmentId === appt.id);
    const patientsAhead = myQueue ? waiting.filter(w => w.serialNo < myQueue.serialNo).length : 0;

    return {
      id: appt.id,
      serialNo: appt.serialNo,
      status: appt.status,
      doctorName: doc?.name ?? "Unknown",
      appointmentDate: appt.appointmentDate,
      currentServingSerial: currentSerial,
      patientsAhead,
    };
  }));

  res.json({ appointments: result });
});

router.get("/appointments/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [appt] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id));
  if (!appt) { res.status(404).json({ error: "Not found" }); return; }
  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, appt.doctorId));
  res.json({ ...appt, doctorName: doc?.name ?? null, createdAt: appt.createdAt.toISOString() });
});

router.patch("/appointments/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const { status, appointmentDate, appointmentTime } = req.body;
  const updates: Record<string, unknown> = {};
  if (status !== undefined) updates.status = status;
  if (appointmentDate !== undefined) updates.appointmentDate = appointmentDate;
  if (appointmentTime !== undefined) updates.appointmentTime = appointmentTime;
  const [appt] = await db.update(appointmentsTable).set(updates).where(eq(appointmentsTable.id, id)).returning();
  if (!appt) { res.status(404).json({ error: "Not found" }); return; }
  const [doc] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, appt.doctorId));
  res.json({ ...appt, doctorName: doc?.name ?? null, createdAt: appt.createdAt.toISOString() });
});

router.post("/appointments/:id/add-to-queue", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const [appt] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id));
  if (!appt) { res.status(404).json({ error: "Not found" }); return; }

  const today = new Date().toISOString().split("T")[0];
  const existing = await db.select().from(queueEntriesTable)
    .where(and(eq(queueEntriesTable.doctorId, appt.doctorId), eq(queueEntriesTable.queueDate, today)));
  const alreadyIn = existing.find(e => e.appointmentId === id);
  if (alreadyIn) { res.status(409).json({ error: "Already in queue" }); return; }

  const [entry] = await db.insert(queueEntriesTable).values({
    doctorId: appt.doctorId, appointmentId: id, patientName: appt.patientName,
    patientPhone: appt.patientPhone, serialNo: existing.length + 1, status: "waiting", queueDate: today,
  }).returning();
  res.status(201).json({ ...entry, createdAt: entry.createdAt.toISOString() });
});

export default router;
