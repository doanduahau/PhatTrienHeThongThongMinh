import { z } from "zod";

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
