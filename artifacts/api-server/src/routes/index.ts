import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import departmentsRouter from "./departments";
import doctorsRouter from "./doctors";
import appointmentsRouter from "./appointments";
import queueRouter from "./queue";
import prescriptionsRouter from "./prescriptions";
import medicinesRouter from "./medicines";
import subscriptionsRouter from "./subscriptions";
import bannersRouter from "./banners";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(departmentsRouter);
router.use(doctorsRouter);
router.use(appointmentsRouter);
router.use(queueRouter);
router.use(prescriptionsRouter);
router.use(medicinesRouter);
router.use(subscriptionsRouter);
router.use(bannersRouter);
router.use(adminRouter);

export default router;
