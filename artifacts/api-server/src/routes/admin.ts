import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, doctorsTable, appointmentsTable, subscriptionsTable } from "@workspace/db";
import { ilike } from "drizzle-orm";

const router: IRouter = Router();

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const allDoctors = await db.select().from(doctorsTable);
  const allAppointments = await db.select().from(appointmentsTable);
  const allSubscriptions = await db.select().from(subscriptionsTable);
  const today = new Date().toISOString().split("T")[0];

  const totalDoctors = allDoctors.length;
  const pendingDoctors = allDoctors.filter(d => d.approvalStatus === "pending").length;
  const approvedDoctors = allDoctors.filter(d => d.approvalStatus === "approved").length;
  const totalAppointments = allAppointments.length;
  const todayAppointments = allAppointments.filter(a => a.appointmentDate === today).length;
  const activeSubscriptions = allSubscriptions.filter(s => s.status === "active").length;
  const pendingPayments = allSubscriptions.filter(s => s.paymentStatus === "unpaid").length;
  const totalRevenue = allSubscriptions.filter(s => s.paymentStatus === "paid").reduce((sum, s) => sum + s.fee, 0);

  // Unique patients = unique phone numbers
  const phones = new Set(allAppointments.map(a => a.patientPhone));
  const totalPatients = phones.size;

  res.json({
    totalDoctors, pendingDoctors, approvedDoctors,
    totalAppointments, todayAppointments,
    activeSubscriptions, pendingPayments, totalRevenue, totalPatients,
  });
});

router.get("/admin/doctors", async (req, res): Promise<void> => {
  const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);
  const offset = (pageNum - 1) * limitNum;

  let all = await db.select().from(doctorsTable);
  if (status) all = all.filter(d => d.approvalStatus === status);
  all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const paged = all.slice(offset, offset + limitNum).map(d => ({
    ...d,
    departmentName: null,
    specialtyName: null,
    locationName: null,
    createdAt: d.createdAt.toISOString(),
  }));

  res.json({ doctors: paged, total: all.length, page: pageNum, limit: limitNum });
});

export default router;
