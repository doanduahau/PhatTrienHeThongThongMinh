import { z } from "zod";
import { DB_ID_MAX } from "../utils/constants.js";

export const ML_MODEL_KEYS = ["featured", "similar", "bundles", "personalized", "search"];

const mlModelKey = z.enum(ML_MODEL_KEYS, {
  errorMap: () => ({ message: "Tính năng gợi ý không hợp lệ." }),
});

export const trainBodySchema = z
  .object({
    key: mlModelKey.nullish(),
  })
  .strict()
  .optional()
  .default({});

export const updateAutoLearnBodySchema = z
  .object({
    enabled: z.boolean().optional(),
    interval_hours: z.coerce
      .number()
      .int("Chu kỳ tự động học phải là số nguyên giờ.")
      .min(1, "Chu kỳ tối thiểu 1 giờ.")
      .max(168, "Chu kỳ tối đa 168 giờ (7 ngày).")
      .optional(),
  })
  .strict()
  .refine((obj) => obj.enabled !== undefined || obj.interval_hours !== undefined, {
    message: "Cần truyền trạng thái bật/tắt hoặc chu kỳ giờ để cập nhật.",
  });

export const updateFeaturedRulesBodySchema = z
  .object({
    min_rating: z.coerce
      .number()
      .min(0, "Điểm đánh giá tối thiểu từ 0 đến 5.")
      .max(5, "Điểm đánh giá tối thiểu từ 0 đến 5.")
      .optional(),
    min_sold_count: z.coerce
      .number()
      .int("Số lượng đã bán phải là số nguyên.")
      .min(0, "Số lượng đã bán không được âm.")
      .optional(),
    overrides: z.record(z.string().min(1), z.boolean().nullable()).optional(),
  })
  .strict()
  .refine(
    (obj) =>
      obj.min_rating !== undefined ||
      obj.min_sold_count !== undefined ||
      obj.overrides !== undefined,
    {
      message: "Cần truyền ít nhất một quy tắc sản phẩm nổi bật.",
    },
  );

const productRef = z.union([
  z.number().int().positive().max(DB_ID_MAX),
  z.string().trim().min(1).max(64),
]);

export const createBundleSampleBodySchema = z
  .object({
    main_product_id: productRef,
    companion_product_ids: z
      .array(productRef)
      .min(1, "Cần chọn ít nhất một sản phẩm mua kèm.")
      .max(20, "Tối đa 20 sản phẩm mua kèm trong một nhóm."),
  })
  .strict();

export const createSearchSampleBodySchema = z
  .object({
    text: z
      .string({ required_error: "Vui lòng nhập câu tìm kiếm mẫu." })
      .trim()
      .min(2, "Câu tìm kiếm mẫu tối thiểu 2 ký tự.")
      .max(300, "Câu tìm kiếm mẫu tối đa 300 ký tự."),
    intent: z.enum(["tim_kiem_san_pham", "ngoai_pham_vi"], {
      errorMap: () => ({ message: "Loại câu tìm kiếm không hợp lệ." }),
    }),
  })
  .strict();

export const createKeywordTagBodySchema = z
  .object({
    keyword: z
      .string({ required_error: "Vui lòng nhập từ khóa." })
      .trim()
      .min(1, "Từ khóa không được để trống.")
      .max(120, "Từ khóa tối đa 120 ký tự."),
    tag_slug: z
      .string({ required_error: "Vui lòng chọn tag tương ứng." })
      .trim()
      .min(1, "Mã tag không được để trống.")
      .max(100, "Mã tag tối đa 100 ký tự."),
  })
  .strict();

export const curationItemIdParamSchema = z.object({
  id: z.string().trim().min(1, "Mã mục không hợp lệ.").max(100),
});

export const createTagBodySchema = z
  .object({
    name: z
      .string({ required_error: "Vui lòng nhập tên tag." })
      .trim()
      .min(1, "Tên tag không được để trống.")
      .max(100, "Tên tag tối đa 100 ký tự."),
    slug: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

export const tagIdParamSchema = z.object({
  id: z.coerce
    .number()
    .int("Mã tag không hợp lệ.")
    .positive("Mã tag không hợp lệ.")
    .max(DB_ID_MAX, "Mã tag không hợp lệ."),
});

export const setTagProductsBodySchema = z
  .object({
    productIds: z
      .array(
        z.coerce
          .number()
          .int("Mã sản phẩm phải là số nguyên.")
          .positive("Mã sản phẩm phải lớn hơn 0.")
          .max(DB_ID_MAX, "Mã sản phẩm không hợp lệ."),
      )
      .max(500, "Tối đa 500 sản phẩm cho một tag."),
  })
  .strict();
