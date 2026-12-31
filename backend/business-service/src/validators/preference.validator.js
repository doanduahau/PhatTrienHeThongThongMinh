import { z } from "zod";
import { getPreferenceConfig } from "../services/preference.service.js";

export const preferenceSchema = z.object({
  categorySlug: z.string().regex(/^[a-z0-9-]+$/).max(50).optional(),
  budgetMin: z.number().finite().min(0).max(9999999999999.99).optional(),
  budgetMax: z.number().finite().min(0).max(9999999999999.99).optional(),
  attributes: z.record(z.union([z.string().max(100), z.boolean()])).optional(),
}).strict().superRefine((value, ctx) => {
  if (value.budgetMin !== undefined && value.budgetMax !== undefined && value.budgetMin > value.budgetMax) {
    ctx.addIssue({ code: "custom", path: ["budgetMax"], message: "Ngân sách tối đa phải lớn hơn hoặc bằng tối thiểu!" });
  }
  for (const [key, selected] of Object.entries(value.attributes ?? {})) {
    const field = getPreferenceConfig(value.categorySlug)?.fields.find((item) => item.key === key);
    if (!field || !field.options.some((option) => option.value === selected)) {
      ctx.addIssue({ code: "custom", path: ["attributes", key], message: "Lựa chọn không phù hợp với danh mục!" });
    }
  }
});

export const savedPreferenceSchema = z.union([
  preferenceSchema,
  z.object({
    categories: z.array(preferenceSchema.refine((value) => Boolean(value.categorySlug)))
      .min(1)
      .refine((items) => new Set(items.map((item) => item.categorySlug)).size === items.length,
        "Danh mục sở thích không được trùng nhau!"),
  }).strict(),
]);
