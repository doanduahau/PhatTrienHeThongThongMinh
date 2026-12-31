import { Router } from "express";
import * as paymentController from "../controllers/payment.controller.js";

const router = Router();

router.get("/", paymentController.getPaymentInfo);
router.post("/momo/ipn", paymentController.momoNotification);
router.get("/vnpay/ipn", paymentController.vnpayNotification);

export default router;
