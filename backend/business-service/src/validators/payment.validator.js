import { z } from "zod";

export const paymentSettingsSchema = z.object({
  momoPhone: z.string().trim().regex(/^(?:0[35789]\d{8})?$/, "Nhập số điện thoại MoMo gồm 10 chữ số."),
  vietQrRecipient: z.object({
    bankCode: z.string().trim().max(20),
    account: z.string().trim().regex(/^\d{0,19}$/, "Số tài khoản chỉ chứa chữ số, tối đa 19 ký tự."),
    holder: z.string().trim().max(100),
  }),
});

// MoMo Long values must round-trip exactly when the signature is rebuilt.
const safeInteger = z.number().int().safe();

export const momoNotificationSchema = z.object({
  amount: safeInteger.positive(),
  extraData: z.string(),
  message: z.string(),
  orderId: z.string().uuid(),
  orderInfo: z.string(),
  orderType: z.string(),
  partnerCode: z.string(),
  payType: z.string(),
  requestId: z.string().uuid(),
  responseTime: safeInteger,
  resultCode: safeInteger,
  transId: safeInteger,
  signature: z.string().regex(/^[a-f\d]{64}$/i),
});
