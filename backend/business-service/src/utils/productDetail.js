import { AppError } from "./AppError.js";
import { detailSchemas } from "../validators/product.validator.js";
import { toFieldErrors } from "../validators/validate.js";

/**
 * Map slug danh mục -> tên delegate Prisma của bảng chi tiết tương ứng.
 * Hỗ trợ đầy đủ 9 danh mục trên Supabase + slug "setup" tổng quát.
 */
const DETAIL_MODELS = Object.freeze({
  "chuot": "mouse",
  "ban-phim": "keyboard",
  "tai-nghe": "headphone",
  "soundcard": "headphone",
  "lot-chuot": "mousepad",
  "setup": "setup",
  "ghe": "setup",
  "ban": "setup",
  "arm-man-hinh": "setup",
  "phu-kien-cong-thai-hoc": "setup",
});

const LEGACY_TABLE_COLUMNS = Object.freeze({
  mouse: ["connectivity", "handOrientation", "weightG", "pollingRateHz", "switchType", "sensor"],
  keyboard: ["connectivity", "layout", "hasRapidTrigger", "hasHotswap", "supportMacos", "pollingRateHz", "switch"],
  headphone: ["connectivity", "headphoneType", "hasMic", "hasAnc"],
  setup: ["setupCategory", "maxLoadKg"],
  mousepad: ["padType", "mouseControl", "speed", "surface", "base", "size"],
});

const LEGACY_REQUIRED_COLUMNS = Object.freeze({
  mouse: ["connectivity", "handOrientation", "weightG"],
  keyboard: ["connectivity", "layout"],
  headphone: ["connectivity", "headphoneType"],
  setup: ["setupCategory"],
  mousepad: [],
});

const LEGACY_INT_COLUMNS = new Set(["pollingRateHz", "maxLoadKg"]);
const LEGACY_FLOAT_COLUMNS = new Set(["weightG"]);
const LEGACY_BOOLEAN_COLUMNS = new Set([
  "hasRapidTrigger",
  "hasHotswap",
  "supportMacos",
  "hasMic",
  "hasAnc",
]);
const META_KEYS = new Set(["id", "productId", "createdAt"]);

export const getDetailModel = (slug) => DETAIL_MODELS[slug] ?? null;

export const isPlainObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const stripMetaKeys = (detail) =>
  Object.fromEntries(Object.entries(detail).filter(([k]) => !META_KEYS.has(k)));

/**
 * Validate thông số chi tiết theo slug (fallback khi chưa có CategorySpec trong DB).
 */
export const parseDetail = (slug, detail) => {
  const model = getDetailModel(slug);
  if (!model) return null;

  const schema = detailSchemas[slug];
  if (!schema) return null;

  if (detail === undefined || detail === null) {
    throw new AppError("Danh mục này yêu cầu thông số chi tiết sản phẩm!", {
      data: { slug },
    });
  }

  const result = schema.safeParse(detail);
  if (!result.success) {
    throw new AppError("Thông số chi tiết sản phẩm không hợp lệ!", {
      data: toFieldErrors(result.error),
    });
  }

  return { model, data: result.data };
};

/**
 * Validate thông số chi tiết dựa trên danh sách CategorySpec từ DB.
 * Trả về { model, tableData, customData }:
 * - tableData: dữ liệu ghi vào bảng chi tiết legacy (mice/keyboards/...) nếu đủ cột bắt buộc
 * - customData: dữ liệu thông số mở rộng ghi vào products.specs (JSONB)
 */
export const parseDetailWithSpecs = (slug, detail, categorySpecs) => {
  const model = getDetailModel(slug);

  if (!Array.isArray(categorySpecs) || categorySpecs.length === 0) {
    if (detail === undefined || detail === null) {
      return { model, tableData: null, customData: null };
    }
    if (!isPlainObject(detail)) {
      throw new AppError("Thông số chi tiết sản phẩm không hợp lệ!", {
        data: { detail: "Thông số phải là đối tượng JSON!" },
      });
    }
    const cleaned = stripMetaKeys(detail);
    return {
      model: null,
      tableData: null,
      customData: Object.keys(cleaned).length > 0 ? cleaned : null,
    };
  }

  const hasRequiredSpec = categorySpecs.some((s) => s.required);
  if (detail === undefined || detail === null) {
    if (hasRequiredSpec) {
      throw new AppError("Danh mục này yêu cầu thông số chi tiết sản phẩm!", {
        data: { slug },
      });
    }
    return { model, tableData: null, customData: null };
  }

  if (!isPlainObject(detail)) {
    throw new AppError("Thông số chi tiết sản phẩm không hợp lệ!", {
      data: { detail: "Thông số phải là đối tượng JSON!" },
    });
  }

  const cleanedDetail = stripMetaKeys(detail);
  const errors = {};
  const validated = {};

  for (const spec of categorySpecs) {
    const rawVal = cleanedDetail[spec.key];
    const isMissing =
      rawVal === undefined ||
      rawVal === null ||
      (typeof rawVal === "string" && rawVal.trim() === "");

    if (isMissing) {
      if (spec.required) {
        errors[spec.key] = `${spec.label} là bắt buộc!`;
      }
      continue;
    }

    if (spec.kind === "select") {
      const strVal = String(rawVal).trim();
      const options = Array.isArray(spec.options) ? spec.options : [];
      if (options.length > 0) {
        const allowed = options.map((o) => String(o.value));
        if (!allowed.includes(strVal)) {
          errors[spec.key] = `${spec.label} chỉ nhận: ${allowed.join(", ")}`;
          continue;
        }
      }
      validated[spec.key] = strVal;
    } else if (spec.kind === "number") {
      const num = typeof rawVal === "number" ? rawVal : Number(String(rawVal).trim());
      if (typeof rawVal === "boolean" || Number.isNaN(num) || !Number.isFinite(num)) {
        errors[spec.key] = `${spec.label} phải là số hợp lệ!`;
        continue;
      }
      if (spec.key === "weightG" && (num <= 0 || num > 999.9)) {
        errors[spec.key] = "Trọng lượng phải lớn hơn 0 và tối đa 999.9g!";
        continue;
      }
      validated[spec.key] = num;
    } else if (spec.kind === "boolean") {
      if (typeof rawVal === "boolean") {
        validated[spec.key] = rawVal;
      } else if (rawVal === "true" || rawVal === "1") {
        validated[spec.key] = true;
      } else if (rawVal === "false" || rawVal === "0") {
        validated[spec.key] = false;
      } else {
        errors[spec.key] = `${spec.label} phải là giá trị đúng/sai (boolean)!`;
        continue;
      }
    } else {
      const strVal = String(rawVal).trim();
      if (strVal.length > 255) {
        errors[spec.key] = `${spec.label} tối đa 255 ký tự!`;
        continue;
      }
      validated[spec.key] = strVal;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError("Thông số chi tiết sản phẩm không hợp lệ!", { data: errors });
  }

  const legacyCols = model ? (LEGACY_TABLE_COLUMNS[model] ?? []) : [];
  const requiredLegacyCols = model ? (LEGACY_REQUIRED_COLUMNS[model] ?? []) : [];

  const tableData = {};
  const customData = {};

  for (const [key, val] of Object.entries(validated)) {
    if (model && legacyCols.includes(key)) {
      if (LEGACY_INT_COLUMNS.has(key)) {
        tableData[key] = Math.trunc(Number(val));
      } else if (LEGACY_FLOAT_COLUMNS.has(key)) {
        tableData[key] = Number(val);
      } else if (LEGACY_BOOLEAN_COLUMNS.has(key)) {
        tableData[key] = val === true || val === "true" || val === "1";
      } else {
        tableData[key] = val;
      }
    } else {
      customData[key] = val;
    }
  }

  // Soundcard dùng chung bảng headphones (headphoneType NOT NULL), tự gán mặc định nếu spec bỏ qua.
  if (slug === "soundcard" && tableData.connectivity && tableData.headphoneType === undefined) {
    tableData.headphoneType = "soundcard";
  }

  const hasAllRequiredLegacy =
    Boolean(model) &&
    requiredLegacyCols.every((col) => tableData[col] !== undefined && tableData[col] !== null);

  if (!hasAllRequiredLegacy) {
    return {
      model: null,
      tableData: null,
      customData: Object.keys(validated).length > 0 ? validated : null,
    };
  }

  return {
    model,
    tableData: Object.keys(tableData).length > 0 ? tableData : null,
    customData: Object.keys(customData).length > 0 ? customData : null,
  };
};
