import { prisma } from "../clients/prisma.client.js";
import { mlClient } from "../clients/ml.client.js";
import { getPreferenceConfig } from "./preference.service.js";

/**
 * Tìm kiếm thông minh: ML (Multinomial Naive Bayes + TF-IDF + Regex) phân tích câu truy vấn,
 * backend tự dựng filter Prisma. Nhờ vậy schema CSDL chỉ tồn tại ở backend.
 */

const CATEGORY_SLUG_MAP = {
  chuot: "chuot",
  mouse: "chuot",
  tai_nghe: "tai-nghe",
  headphone: "tai-nghe",
  soundcard: "soundcard",
  ban_phim: "ban-phim",
  keyboard: "ban-phim",
  ghe: "ghe",
  chair: "ghe",
  ban: "ban",
  desk: "ban",
  arm: "arm-man-hinh",
  phu_kien: "phu-kien-cong-thai-hoc",
  lot_chuot: "lot-chuot",
  mousepad: "lot-chuot",
};

const productInclude = {
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true } },
};

const containsInsensitive = (value) => ({ contains: value, mode: "insensitive" });

const isMouse = (filter) => ({ mouse: { is: filter } });
const isKeyboard = (filter) => ({ keyboard: { is: filter } });
const isHeadphone = (filter) => ({ headphone: { is: filter } });

const buildConnectivityFilters = (values = []) => {
  const filters = [];
  const wantsWireless = values.includes("wireless");

  if (values.includes("multi")) {
    return [isMouse({ connectivity: "tri_mode" }), isKeyboard({ connectivity: "tri_mode" })];
  }

  if (wantsWireless) {
    filters.push(
      isMouse({ connectivity: { in: ["wireless", "tri_mode"] } }),
      isKeyboard({ connectivity: { in: ["wireless", "tri_mode"] } }),
      isHeadphone({ connectivity: { in: ["wireless_2.4g", "bluetooth"] } }),
    );
  }

  if (values.includes("wired")) {
    filters.push(
      isMouse({ connectivity: "wired" }),
      isKeyboard({ connectivity: "wired" }),
      isHeadphone({ connectivity: "wired_3.5mm" }),
    );
  }

  if (values.includes("bluetooth")) {
    filters.push(
      isHeadphone({ connectivity: "bluetooth" }),
      isMouse({ connectivity: "tri_mode" }),
      isKeyboard({ connectivity: "tri_mode" }),
    );
  }

  return filters;
};

/**
 * Chuyển kết quả parse của ML thành `where` của Prisma.
 */
export const buildSmartSearchWhere = (
  hardConstraints = {},
  rawQuery = "",
) => {
  const clauses = [];

  const categorySlugs = [
    ...new Set(
      (hardConstraints.categories ?? [])
        .map((key) => CATEGORY_SLUG_MAP[key])
        .filter(Boolean),
    ),
  ];
  if (categorySlugs.length > 0) {
    clauses.push({ category: { slug: { in: categorySlugs } } });
  }

  const brandConditions = [];
  for (const brand of hardConstraints.brands ?? []) {
    brandConditions.push({ brand: { name: containsInsensitive(brand) } });
    brandConditions.push({ name: containsInsensitive(brand) });
  }
  if (brandConditions.length > 0) {
    clauses.push({ OR: brandConditions });
  }

  if (hardConstraints.keyword) {
    clauses.push({ name: containsInsensitive(hardConstraints.keyword) });
  }

  const price = {};
  if (hardConstraints.min_price != null) price.gte = hardConstraints.min_price;
  if (hardConstraints.max_price != null) price.lte = hardConstraints.max_price;
  if (Object.keys(price).length > 0) {
    clauses.push({ price });
  }

  const connectivityFilters = buildConnectivityFilters(hardConstraints.connectivity ?? []);
  if (connectivityFilters.length > 0) {
    clauses.push({ OR: connectivityFilters });
  }

  if (hardConstraints.max_weight_g) {
    clauses.push(isMouse({ weightG: { lte: hardConstraints.max_weight_g } }));
  }
  if (hardConstraints.min_weight_g) {
    clauses.push(isMouse({ weightG: { gte: hardConstraints.min_weight_g } }));
  }

  if (hardConstraints.polling_rate_hz) {
    clauses.push({
      OR: [
        isMouse({ pollingRateHz: { gte: hardConstraints.polling_rate_hz } }),
        isKeyboard({ pollingRateHz: { gte: hardConstraints.polling_rate_hz } }),
      ],
    });
  }

  if (typeof hardConstraints.hotswap === "boolean") {
    clauses.push(isKeyboard({ hasHotswap: hardConstraints.hotswap }));
  }
  if (typeof hardConstraints.mac_support === "boolean") {
    clauses.push(isKeyboard({ supportMacos: hardConstraints.mac_support }));
  }
  if (typeof hardConstraints.has_mic === "boolean") {
    clauses.push(isHeadphone({ hasMic: hardConstraints.has_mic }));
  }
  if (typeof hardConstraints.noise_cancelling === "boolean") {
    clauses.push(isHeadphone({ hasAnc: hardConstraints.noise_cancelling }));
  }

  // Thuộc tính được trích xuất trực tiếp từ truy vấn, đối chiếu cột thông số DB.
  if (hardConstraints.layout) clauses.push(isKeyboard({ layout: hardConstraints.layout }));
  if (typeof hardConstraints.rapid_trigger === "boolean") {
    clauses.push(isKeyboard({ hasRapidTrigger: hardConstraints.rapid_trigger }));
  }
  if (hardConstraints.hand_orientation) {
    clauses.push(isMouse({ handOrientation: hardConstraints.hand_orientation }));
  }
  if (hardConstraints.switch_type) {
    clauses.push(isMouse({ switchType: containsInsensitive(hardConstraints.switch_type) }));
  }
  if (hardConstraints.switch) {
    const switchKeywords = {
      Linear: ["Linear", "Red", "Yellow", "Silver", "Magnetic"],
      Tactile: ["Tactile", "Brown", "Banana", "Purple"],
      Clicky: ["Clicky", "Blue", "Green"],
    }[hardConstraints.switch] ?? [hardConstraints.switch];
    clauses.push({ OR: switchKeywords.map((value) => isKeyboard({ switch: containsInsensitive(value) })) });
  }
  if (hardConstraints.headphone_type) {
    clauses.push(isHeadphone({ headphoneType: hardConstraints.headphone_type }));
  }
  if (hardConstraints.color) {
    const colorKeywords = {
      pink: ["pink", "hồng", "rose"],
      white: ["white", "trắng"],
      black: ["black", "đen"],
      silver: ["silver", "bạc"],
      gray: ["gray", "grey", "xám"],
      purple: ["purple", "tím"],
      orange: ["orange", "cam"],
      yellow: ["yellow", "vàng"],
      green: ["green", "xanh lá"],
      blue: ["blue", "navy", "cyan", "xanh"],
      red: ["red", "đỏ"],
      brown: ["brown", "nâu"],
    }[hardConstraints.color] ?? [hardConstraints.color];
    clauses.push({ OR: colorKeywords.map((value) => ({ color: containsInsensitive(value) })) });
  }
  if (hardConstraints.sensor) {
    clauses.push(isMouse({ sensor: containsInsensitive(hardConstraints.sensor) }));
  }
  if (hardConstraints.pad_type) {
    clauses.push(isMousepad({ padType: containsInsensitive(hardConstraints.pad_type) }));
  }
  if (hardConstraints.size) {
    clauses.push(isMousepad({ size: containsInsensitive(hardConstraints.size) }));
  }
  if (hardConstraints.min_max_load_kg != null) {
    clauses.push(isSetup({ maxLoadKg: { gte: hardConstraints.min_max_load_kg } }));
  }
  if (typeof hardConstraints.silent === "boolean") {
    const silentFilter = hardConstraints.silent
      ? containsInsensitive("silent")
      : { not: { contains: "silent" }, mode: "insensitive" };
    clauses.push({ OR: [
      isMouse({ switchType: silentFilter }),
      isKeyboard({ switch: silentFilter }),
    ] });
  }

  // Không bóc tách được gì -> tìm tự do theo tên/hãng, tránh trả toàn bộ sản phẩm.
  if (clauses.length === 0) {
    const trimmed = rawQuery.trim();
    if (trimmed) {
      clauses.push({
        OR: [
          { name: containsInsensitive(trimmed) },
          { brand: { name: containsInsensitive(trimmed) } },
        ],
      });
    } else {
      return { id: -1 };
    }
  }

  return clauses.length === 1 ? clauses[0] : { AND: clauses };
};

const normalizeAnalysis = (parsed) => ({
  intent: parsed.intent,
  confidence: parsed.confidence,
  isSearch: parsed.is_search,
  shouldQueryDb: parsed.should_query_db,
  hardConstraints: parsed.hard_constraints ?? {},
});

const emptyPage = (page, limit) => ({
  page,
  limit,
  total: 0,
  totalPages: 1,
});

const tokenizeSearchQuery = (rawQuery = "") =>
  rawQuery
    .trim()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 || /^[0-9a-zA-Z]$/.test(token));

const buildTokenNameWhere = (rawQuery = "") => {
  const tokens = tokenizeSearchQuery(rawQuery);
  if (tokens.length === 0) return null;
  const clauses = tokens.map((token) => ({
    OR: [
      { name: containsInsensitive(token) },
      { brand: { name: containsInsensitive(token) } },
    ],
  }));
  return clauses.length === 1 ? clauses[0] : { AND: clauses };
};

const hasOnlyBroadTaxonomyConstraints = (constraints = {}) => {
  if (constraints.keyword) return false;
  const specificKeys = [
    "min_price",
    "max_price",
    "max_weight_g",
    "min_weight_g",
    "polling_rate_hz",
    "hotswap",
    "mac_support",
    "has_mic",
    "noise_cancelling",
    "silent",
    "layout",
    "rapid_trigger",
    "hand_orientation",
    "switch_type",
    "switch",
    "headphone_type",
    "color",
    "sensor",
    "pad_type",
    "size",
    "min_max_load_kg",
  ];
  if (specificKeys.some((key) => constraints[key] != null)) return false;
  return (constraints.connectivity?.length ?? 0) === 0;
};

export const smartSearch = async (query, { page = 1, limit = 20, preferences } = {}) => {
  // Explicit onboarding choices already have validated product attributes.
  // Preserve them exactly rather than guessing their meaning from the display query.
  const parsed = preferences ? null : await mlClient.parseSearch(query);
  const source = preferences ? "preferences" : parsed ? "ml" : "fallback";

  const analysis = parsed
    ? normalizeAnalysis(parsed)
    : {
        intent: "tim_kiem_san_pham",
        confidence: 0,
        isSearch: true,
        shouldQueryDb: true,
        hardConstraints: {},
      };

  if (analysis.shouldQueryDb === false || analysis.isSearch === false) {
    const tokenWhere = buildTokenNameWhere(query);
    if (tokenWhere) {
      const fallbackWhere = { ...tokenWhere, isActive: true };
      const [items, total] = await prisma.$transaction([
        prisma.product.findMany({
          where: fallbackWhere,
          orderBy: [{ rating: "desc" }, { price: "asc" }],
          skip: (page - 1) * limit,
          take: limit,
          include: productInclude,
        }),
        prisma.product.count({ where: fallbackWhere }),
      ]);
      if (total > 0) {
        return {
          query,
          source: "catalog",
          analysis: {
            ...analysis,
            intent: "tim_kiem_san_pham",
            isSearch: true,
            shouldQueryDb: true,
          },
          items: items.map((product) => ({
            ...product,
            isInStock: product.stockQuantity > 0,
          })),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
          },
        };
      }
    }
    return { query, source, analysis, items: [], pagination: emptyPage(page, limit) };
  }

  let preferenceWhere;
  if (preferences) {
    const config = getPreferenceConfig(preferences.categorySlug);
    const fields = { category: { slug: preferences.categorySlug } };
    const constraints = { categories: [preferences.categorySlug.replaceAll("-", "_")] };
    const price = {};
    if (preferences.budgetMin !== undefined) {
      price.gte = preferences.budgetMin;
      constraints.min_price = preferences.budgetMin;
    }
    if (preferences.budgetMax !== undefined) {
      price.lte = preferences.budgetMax;
      constraints.max_price = preferences.budgetMax;
    }
    if (Object.keys(price).length) fields.price = price;
    const detail = {};
    const constraintKeys = { connectivity: "connectivity", handOrientation: "hand_orientation", layout: "layout", supportMacos: "mac_support", headphoneType: "headphone_type", hasMic: "has_mic", hasAnc: "noise_cancelling", size: "size" };
    for (const [key, value] of Object.entries(preferences.attributes ?? {})) {
      detail[key] = key === "connectivity" && ["wired", "wireless"].includes(value)
        ? { in: [value, "tri_mode"] } : value;
      constraints[constraintKeys[key]] = key === "connectivity" ? [value] : value;
    }
    if (config && Object.keys(detail).length) fields[config.relation] = { is: detail };
    preferenceWhere = fields;
    analysis.hardConstraints = constraints;
    analysis.confidence = 1;
  }

  // Hàng đã ngưng bán không xuất hiện trong kết quả tìm kiếm.
  const baseWhere = preferenceWhere ?? buildSmartSearchWhere(analysis.hardConstraints, query);
  const where = {
    ...baseWhere,
    isActive: true,
    ...(preferences ? { stockQuantity: { gt: 0 } } : {}),
  };

  if (!preferences && hasOnlyBroadTaxonomyConstraints(analysis.hardConstraints)) {
    const tokenWhere = buildTokenNameWhere(query);
    if (tokenWhere && tokenizeSearchQuery(query).length >= 2) {
      const narrowedWhere = {
        AND: [baseWhere, tokenWhere],
        isActive: true,
      };
      const [narrowedItems, narrowedTotal] = await prisma.$transaction([
        prisma.product.findMany({
          where: narrowedWhere,
          orderBy: [{ rating: "desc" }, { price: "asc" }],
          skip: (page - 1) * limit,
          take: limit,
          include: productInclude,
        }),
        prisma.product.count({ where: narrowedWhere }),
      ]);
      if (narrowedTotal > 0) {
        return {
          query,
          source,
          analysis,
          items: narrowedItems.map((product) => ({
            ...product,
            isInStock: product.stockQuantity > 0,
          })),
          pagination: {
            page,
            limit,
            total: narrowedTotal,
            totalPages: Math.max(1, Math.ceil(narrowedTotal / limit)),
          },
        };
      }
    }
  }

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy: preferences
        ? [{ rating: "desc" }, { ratingCount: "desc" }, { price: "asc" }, { id: "asc" }]
        : [{ rating: "desc" }, { price: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: productInclude,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    query,
    source,
    analysis,
    items: items.map((product) => ({
      ...product,
      isInStock: product.stockQuantity > 0,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};
