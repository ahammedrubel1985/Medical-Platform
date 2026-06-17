import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, appSettingsTable, usersTable } from "@workspace/db";

const router: IRouter = Router();

async function getRole(auth: string | undefined): Promise<string | null> {
  if (!auth) return null;
  try {
    const decoded = Buffer.from(auth.replace("Bearer ", ""), "base64").toString();
    const [userId] = decoded.split(":");
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(userId)));
    // Trust the persisted role, not the (unsigned) token's role claim.
    return user?.role ?? null;
  } catch { return null; }
}

async function ensureAppSettings() {
  const [existing] = await db.select().from(appSettingsTable).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(appSettingsTable).values({}).returning();
  return created;
}

// Public — used by the prescription print view to compute effective QR visibility.
router.get("/app-settings", async (_req, res): Promise<void> => {
  const settings = await ensureAppSettings();
  res.json({ prescriptionQrEnabled: settings.prescriptionQrEnabled });
});

// Admin only — global prescription QR toggle.
router.put("/admin/app-settings", async (req, res): Promise<void> => {
  const role = await getRole(req.headers.authorization);
  if (role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const current = await ensureAppSettings();

  const updates: Record<string, unknown> = {};
  if (typeof req.body.prescriptionQrEnabled === "boolean") {
    updates.prescriptionQrEnabled = req.body.prescriptionQrEnabled;
  }

  const [settings] = await db.update(appSettingsTable).set(updates)
    .where(eq(appSettingsTable.id, current.id)).returning();
  res.json({ prescriptionQrEnabled: settings.prescriptionQrEnabled });
});

export default router;
