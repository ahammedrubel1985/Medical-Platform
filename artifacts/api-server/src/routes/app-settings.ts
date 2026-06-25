import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, appSettingsTable, usersTable } from "@workspace/db";
import { verifyAuthToken } from "../lib/token";

const router: IRouter = Router();

async function getRole(auth: string | undefined): Promise<string | null> {
  const claims = verifyAuthToken(auth);
  if (!claims) return null;
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, claims.userId));
    // Trust the persisted role, not the token's role claim.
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
  res.json({
    prescriptionQrEnabled: settings.prescriptionQrEnabled,
    noticeText: settings.noticeText ?? null,
    noticeEnabled: settings.noticeEnabled,
  });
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
  if (req.body.noticeText !== undefined) updates.noticeText = req.body.noticeText;
  if (typeof req.body.noticeEnabled === "boolean") updates.noticeEnabled = req.body.noticeEnabled;

  const [settings] = await db.update(appSettingsTable).set(updates)
    .where(eq(appSettingsTable.id, current.id)).returning();
  res.json({
    prescriptionQrEnabled: settings.prescriptionQrEnabled,
    noticeText: settings.noticeText ?? null,
    noticeEnabled: settings.noticeEnabled,
  });
});

export default router;
