import * as paymentService from "../services/payment.service.js";
import { sendSuccess, sendAppError, sendError } from "../utils/response.js";
import { orderIdParamSchema } from "../validators/order.validator.js";
import { momoNotificationSchema, paymentSettingsSchema } from "../validators/payment.validator.js";

export const getPaymentInfo = async (_req, res) => {
  try {
    const data = await paymentService.getPaymentInfo();
    return sendSuccess(res, data, "Lấy thông tin thanh toán thành công!");
  } catch (error) {
    return sendAppError(res, error, "Lấy thông tin thanh toán thất bại!");
  }
};

export const getPaymentSettings = async (_req, res) => {
  try {
    res.set("Cache-Control", "private, no-store");
    const data = await paymentService.getPaymentSettings();
    return sendSuccess(res, data, "Lấy cấu hình thanh toán thành công!");
  } catch (error) {
    return sendAppError(res, error, "Không tải được cấu hình thanh toán.");
  }
};

export const updatePaymentSettings = async (req, res) => {
  const settings = paymentSettingsSchema.safeParse(req.body);
  if (!settings.success) {
    return sendError(res, settings.error.issues[0].message, "400", null, 400);
  }
  try {
    res.set("Cache-Control", "private, no-store");
    const data = await paymentService.savePaymentSettings(settings.data);
    return sendSuccess(res, data, "Đã lưu cấu hình thanh toán.");
  } catch (error) {
    return sendAppError(res, error, "Không lưu được cấu hình thanh toán.");
  }
};

export const getVietQr = async (req, res) => {
  const params = orderIdParamSchema.safeParse(req.params);
  if (!params.success) return sendError(res, "Mã đơn không hợp lệ.", "400", null, 400);
  try {
    const data = await paymentService.getVietQr(req.user.id, params.data.id);
    res.set("Cache-Control", "private, no-store");
    return sendSuccess(res, data, "Lấy mã VietQR thành công!");
  } catch (error) {
    return sendAppError(res, error, "Không lấy được mã VietQR.");
  }
};

export const startMomo = async (req, res) => {
  const params = orderIdParamSchema.safeParse(req.params);
  if (!params.success) return sendError(res, "Mã đơn không hợp lệ.", "400", null, 400);
  try {
    const data = await paymentService.startMomo(req.user.id, params.data.id);
    res.set("Cache-Control", "private, no-store");
    return sendSuccess(res, data, "Đã mở phiên thanh toán MoMo!");
  } catch (error) {
    return sendAppError(res, error, "Không mở được phiên thanh toán MoMo.");
  }
};

export const momoNotification = async (req, res) => {
  const notification = momoNotificationSchema.safeParse(req.body);
  if (!notification.success) return sendError(res, "Thông báo MoMo không hợp lệ.", "400", null, 400);
  try {
    await paymentService.acceptMomoNotification(notification.data);
    return res.status(204).end();
  } catch (error) {
    return sendAppError(res, error, "Không xử lý được thông báo MoMo.");
  }
};

export const startVnpay = async (req, res) => {
  const params = orderIdParamSchema.safeParse(req.params);
  if (!params.success) return sendError(res, "Mã đơn không hợp lệ.", "400", null, 400);
  try {
    const data = await paymentService.startVnpay(req.user.id, params.data.id, req.ip);
    res.set("Cache-Control", "private, no-store");
    return sendSuccess(res, data, "Đã mở phiên thanh toán VNPAY!");
  } catch (error) {
    return sendAppError(res, error, "Không mở được phiên thanh toán VNPAY.");
  }
};

const vnpayIpnMessages = {
  "00": "Confirm Success",
  "01": "Order not found",
  "02": "Order already confirmed",
  "04": "Invalid amount",
  "97": "Invalid signature",
  "99": "Unknown error",
};

export const vnpayNotification = async (req, res) => {
  res.set("Cache-Control", "no-store");
  let code = "99";
  try {
    code = await paymentService.acceptVnpayNotification(req.query);
  } catch (error) {
    console.error("[VNPAY IPN]", error);
  }
  return res.json({ RspCode: code, Message: vnpayIpnMessages[code] });
};
