import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import * as paymentController from "../controllers/payment.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.post("/", orderController.checkout);
router.get("/", orderController.getMyOrders);
router.get("/:id", orderController.getMyOrderById);
router.get("/:id/payment/vietqr", paymentController.getVietQr);
router.post("/:id/payment/momo", paymentController.startMomo);
router.post("/:id/payment/vnpay", paymentController.startVnpay);
router.patch("/:id/cancel", orderController.cancelMyOrder);

export default router;
