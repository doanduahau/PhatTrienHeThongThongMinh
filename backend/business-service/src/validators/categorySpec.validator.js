import { z } from "zod";
import { DB_ID_MAX } from "../utils/constants.js";

const positiveId = z.coerce
  .number({ invalid_type_error: "id phải là số!" })
  .int("id phải là số nguyên!")
  .positive("id phải lớn hơn 0!")
  .max(DB_ID_MAX, "id không hợp lệ!");

export const categorySpecOptionSchema = z.object({
  value: z
    .string({ required_error: "Giá trị option là bắt buộc!" })
    .trim()
    .min(1, "Giá trị option không được để trống!")
    .max(100, "Giá trị option tối đa 100 ký tự!"),
  label: z
    .string({ required_error: "Nhãn option là bắt buộc!" })
    .trim()
    .min(1, "Nhãn option không được để trống!")
    .max(120, "Nhãn option tối đa 120 ký tự!"),
});

export const specKeySchema = z
  .string({ required_error: "Mã thông số (key) là bắt buộc!" })
  .trim()
  .min(1, "Mã thông số không được để trống!")
  .max(80, "Mã thông số tối đa 80 ký tự!")
  .regex(
    /^[a-zA-Z][a-zA-Z0-9_]*$/,
    "Mã thông số phải bắt đầu bằng chữ cái và chỉ gồm chữ, số, dấu gạch dưới!",
  );

export const specLabelSchema = z
  .string({ required_error: "Tên hiển thị thông số là bắt buộc!" })
  .trim()
  .min(1, "Tên hiển thị không được để trống!")
  .max(120, "Tên hiển thị tối đa 120 ký tự!");

export const specKindSchema = z.enum(["select", "text", "number", "boolean"], {
  errorMap: () => ({ message: "Loại thông số (kind) chỉ nhận: select, text, number, boolean!" }),
});

export const defaultValueSchema = z
  .union([z.string().max(255), z.number().finite(), z.boolean()])
  .nullable()
  .optional();

export const validateSelectOptions = (options) => {
  if (!Array.isArray(options) || options.length === 0) {
    return "Thông số loại select phải có ít nhất 1 lựa chọn (options)!";
  }
  const seen = new Set();
  for (const opt of options) {
    if (seen.has(opt.value)) {
      return `Giá trị option bị trùng: "${opt.value}"!`;
    }
    seen.add(opt.value);
  }
  return null;
};

export const createCategorySpecSchema = z
  .object({
    key: specKeySchema,
    label: specLabelSchema,
    kind: specKindSchema,
    required: z.boolean().optional().default(false),
    options: z.array(categorySpecOptionSchema).nullable().optional(),
    defaultValue: defaultValueSchema,
    sortOrder: z.coerce
      .number({ invalid_type_error: "sortOrder phải là số!" })
      .int("sortOrder phải là số nguyên!")
      .min(0, "sortOrder không được âm!")
      .max(10000, "sortOrder tối đa 10000!")
      .optional()
      .default(0),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "select") {
      const err = validateSelectOptions(data.options);
      if (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: err,
        });
      }
    }
  });

export const updateCategorySpecSchema = z.object({
  key: specKeySchema.optional(),
  label: specLabelSchema.optional(),
  kind: specKindSchema.optional(),
  required: z.boolean().optional(),
  options: z.array(categorySpecOptionSchema).nullable().optional(),
  defaultValue: defaultValueSchema,
  sortOrder: z.coerce
    .number({ invalid_type_error: "sortOrder phải là số!" })
    .int("sortOrder phải là số nguyên!")
    .min(0, "sortOrder không được âm!")
    .max(10000, "sortOrder tối đa 10000!")
    .optional(),
});

export const categorySpecCategoryParamSchema = z.object({
  id: positiveId,
});

export const categorySpecItemParamSchema = z.object({
  id: positiveId,
  specId: positiveId,
});

export const categorySlugParamSchema = z.object({
  slug: z
    .string({ required_error: "Slug là bắt buộc!" })
    .trim()
    .min(2, "Slug không hợp lệ!")
    .max(50, "Slug không hợp lệ!")
    .regex(/^[a-z0-9-]+$/, "Slug không hợp lệ!"),
});

export const categorySpecQuerySchema = z.object({
  categoryId: positiveId.optional(),
  slug: z.string().trim().min(1).max(50).optional(),
});
