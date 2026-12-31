import { z } from "zod";
import {
  DB_ID_MAX,
  ID_CODE_PREFIX,
  ORDER_STATUS_VALUES,
  PAGINATION,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
} from "../utils/constants.js";
import { idCode } from "./idCode.js";
import { dateRangeFields, validateDateRange } from "./dateRange.js";

export const createOrderSchema = z.object({
  shippingMethodId: idCode(ID_CODE_PREFIX.SHIPPING_METHOD, "shippingMethodId"),
  shippingAddress: z
    .string({ required_error: "Địa chỉ giao hàng là bắt buộc!" })
    .trim()
    .min(5, "Địa chỉ giao hàng phải có ít nhất 5 ký tự!")
    .max(255, "Địa chỉ giao hàng tối đa 255 ký tự!"),
  shippingPhone: z
    .string({ required_error: "Số điện thoại là bắt buộc!" })
    .trim()
    .regex(/^[0-9+\s.-]{8,20}$/, "Số điện thoại không hợp lệ!"),
  paymentMethod: z
    .enum([PAYMENT_METHOD.COD, PAYMENT_METHOD.MOMO, PAYMENT_METHOD.VNPAY, PAYMENT_METHOD.VIETQR], {
      errorMap: () => ({ message: "Phương thức thanh toán không hợp lệ." }),
    })
    .default(PAYMENT_METHOD.COD),
});

export const orderIdParamSchema = z.object({
  id: z.coerce
    .number()
    .int("id phải là số nguyên!")
    .positive("id phải lớn hơn 0!")
    .max(DB_ID_MAX, "id không hợp lệ!"),
});

const pageFields = {
  page: z.coerce
    .number()
    .int()
    .min(1, "page phải >= 1!")
    .max(PAGINATION.MAX_PAGE, `page tối đa ${PAGINATION.MAX_PAGE}!`)
    .default(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1, "limit phải >= 1!")
    .max(PAGINATION.MAX_LIMIT, `limit tối đa ${PAGINATION.MAX_LIMIT}!`)
    .default(PAGINATION.DEFAULT_LIMIT),
};

export const myOrdersQuerySchema = z.object({
  ...pageFields,
  status: z.enum(ORDER_STATUS_VALUES).optional(),
});

export const adminOrdersQuerySchema = z.object({
  ...pageFields,
  status: z.enum(ORDER_STATUS_VALUES).optional(),
  userId: z.coerce.number().int().positive().max(DB_ID_MAX, "userId không hợp lệ!").optional(),
  paymentMethod: z.enum(Object.values(PAYMENT_METHOD)).optional(),
  paymentStatus: z.enum(Object.values(PAYMENT_STATUS)).optional(),
  // Match mã đơn DH-, tên/Email khách, số điện thoại nhận hàng. Chuỗi rỗng = không lọc.
  search: z
    .string()
    .trim()
    .max(100, "search tối đa 100 ký tự!")
    .optional()
    .transform((value) => value || undefined),
  ...dateRangeFields,
}).superRefine(validateDateRange);

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES, {
    errorMap: () => ({ message: `status chỉ nhận: ${ORDER_STATUS_VALUES.join(", ")}` }),
  }),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(Object.values(PAYMENT_STATUS), {
    errorMap: () => ({ message: `paymentStatus chỉ nhận: ${Object.values(PAYMENT_STATUS).join(", ")}` }),
  }),
  reconciliation: z.object({
    transferContent: z.string().trim().min(1).max(100).transform(value => value.toUpperCase()),
    amount: z.number().int().positive().safe(),
    reference: z.string().trim().min(1).max(100).regex(/^[a-z0-9-]+$/i).transform(value => value.toUpperCase()),
  }).optional(),
});
