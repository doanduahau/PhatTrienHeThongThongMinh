import { Router } from "express";
import { getPaymentSettings, updatePaymentSettings } from "../controllers/payment.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authenticate, requireAdmin);
router.get("/", getPaymentSettings);
router.put("/", updatePaymentSettings);

export default router;
