import { prisma } from "../clients/prisma.client.js";
import { badRequest, notFound } from "../utils/AppError.js";

const choice = (value, label) => ({ value, label });
const connection = [choice("wired", "Có dây"), choice("wireless", "Không dây"), choice("tri_mode", "Ba chế độ")];
const yesNo = [choice(true, "Có"), choice(false, "Không")];
export const PREFERENCE_FIELDS = {
  chuot: { relation: "mouse", fields: [
    { key: "connectivity", label: "Bạn thích kết nối nào?", options: connection },
    { key: "handOrientation", label: "Bạn thích dáng chuột nào?", options: [choice("symmetrical", "Đối xứng"), choice("ergonomic", "Công thái học")] },
  ] },
  "ban-phim": { relation: "keyboard", fields: [
    { key: "connectivity", label: "Bạn thích kết nối nào?", options: connection },
    { key: "layout", label: "Bạn thích kích thước bàn phím nào?", options: [choice("60%", "60% — nhỏ gọn"), choice("65%", "65% — nhỏ gọn, có phím mũi tên"), choice("75%", "75% — gọn, có hàng phím chức năng"), choice("TKL", "TKL — không có bàn phím số"), choice("Fullsize", "Đầy đủ bàn phím số")] },
    { key: "supportMacos", label: "Bạn cần hỗ trợ macOS?", options: yesNo },
  ] },
  "tai-nghe": { relation: "headphone", fields: [
    { key: "headphoneType", label: "Bạn thích kiểu tai nghe nào?", options: [choice("over_ear", "Chụp tai"), choice("in_ear", "Nhét tai"), choice("on_ear", "Ôm tai")] },
    { key: "connectivity", label: "Bạn thích kết nối nào?", options: [choice("wired_3.5mm", "Có dây 3.5mm"), choice("wireless_2.4g", "Không dây 2.4GHz"), choice("bluetooth", "Bluetooth")] },
    { key: "hasMic", label: "Bạn cần micro?", options: yesNo },
    { key: "hasAnc", label: "Bạn cần chống ồn ANC?", options: yesNo },
  ] },
  "lot-chuot": { relation: "mousepad", fields: [
    { key: "size", label: "Bạn thích kích thước lót chuột nào?", options: ["M", "L", "XL"].map((size) => choice(size, size)) },
  ] },
};
export const getPreferenceConfig = (slug) => Object.hasOwn(PREFERENCE_FIELDS, slug) ? PREFERENCE_FIELDS[slug] : undefined;

export const preferenceProductInclude = { category: { select: { id: true, name: true, slug: true } }, brand: { select: { id: true, name: true } }, mouse: true, keyboard: true, headphone: true, mousepad: true };

export const getPreferences = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { recommendationPreferences: true, preferencesCompletedAt: true } });
  if (!user) throw notFound("Không tồn tại người dùng!");
  return { completed: Boolean(user.preferencesCompletedAt), preferences: user.recommendationPreferences ?? {} };
};

export const savePreferences = async (userId, preferences) => {
  if (preferences.categories) {
    const slugs = preferences.categories.map((item) => item.categorySlug);
    const count = await prisma.category.count({ where: { slug: { in: slugs } } });
    if (count !== slugs.length) throw badRequest("Danh mục không tồn tại!");
  } else if (preferences.categorySlug) {
    const category = await prisma.category.findUnique({ where: { slug: preferences.categorySlug }, select: { id: true } });
    if (!category) throw badRequest("Danh mục không tồn tại!");
  }
  const user = await prisma.user.update({ where: { id: userId }, data: { recommendationPreferences: preferences, preferencesCompletedAt: new Date() }, select: { recommendationPreferences: true } });
  return { completed: true, preferences: user.recommendationPreferences ?? {} };
};

export const getPreferenceOptions = async () => {
  const categories = await prisma.category.findMany({
    where: { products: { some: { isActive: true } } }, orderBy: { id: "asc" },
    select: { slug: true, name: true, products: { where: { isActive: true }, include: { mouse: true, keyboard: true, headphone: true, mousepad: true }, orderBy: { price: "asc" } } },
  });
  return { categories: categories.map(({ slug, name, products }) => {
    const prices = products.map((p) => Number(p.price));
    const thresholds = [...new Set([0.25, 0.5, 0.75].map((q) => Math.ceil(prices[Math.floor((prices.length - 1) * q)] / 100000) * 100000))].filter((p) => p > 0 && p < prices.at(-1));
    const money = (value) => `${value.toLocaleString("vi-VN")} ₫`;
    const budgetOptions = thresholds.map((max, i) => ({ label: i ? `${money(thresholds[i - 1])} – ${money(max)}` : `Đến ${money(max)}`, ...(i ? { min: thresholds[i - 1] + 1 } : {}), max }));
    if (thresholds.length) budgetOptions.push({ label: `Trên ${money(thresholds.at(-1))}`, min: thresholds.at(-1) + 1 });
    const config = getPreferenceConfig(slug);
    const attributes = (config?.fields ?? []).map((field) => ({ ...field, options: field.options.filter(({ value }) => products.some((p) => p[config.relation]?.[field.key] === value)) })).filter((field) => field.options.length > 0);
    return { slug, name, budgetOptions, attributes };
  }) };
};

// Preferences are explicit declarations, not synthetic product views. Budget is a
// constraint; optional attributes are soft matches so sparse catalogs stay useful.
export const rankPreferenceProducts = (products, preferences, limit) => {
  const fields = getPreferenceConfig(preferences.categorySlug);
  const selected = Object.entries(preferences.attributes ?? {});
  const candidates = products.filter((p) => (!preferences.categorySlug || p.category?.slug === preferences.categorySlug)
    && (preferences.budgetMin === undefined || Number(p.price) >= preferences.budgetMin)
    && (preferences.budgetMax === undefined || Number(p.price) <= preferences.budgetMax));
  return candidates.map((product) => ({ product, score: selected.length ? selected.filter(([key, value]) => {
    const actual = product[fields?.relation]?.[key];
    return actual === value || (key === "connectivity" && actual === "tri_mode" && ["wired", "wireless"].includes(value));
  }).length / selected.length : 0 }))
    .sort((a, b) => b.score - a.score || Number(b.product.rating) - Number(a.product.rating) || a.product.id - b.product.id)
    .slice(0, limit).map(({ product, score }, index) => {
      const { mouse: _mouse, keyboard: _keyboard, headphone: _headphone, mousepad: _mousepad, ...base } = product;
      return { ...base, isInStock: product.stockQuantity > 0, score, rank: index + 1 };
    });
};

export const getPreferenceRecommendations = async (preferences, limit, categorySlugs = []) => {
  if (preferences.categories) {
    const selected = preferences.categories.filter((item) => !categorySlugs.length || categorySlugs.includes(item.categorySlug));
    if (!selected.length) return null;
    const groups = await Promise.all(selected.map((item) => getPreferenceRecommendations(item, limit)));
    const items = [];
    for (let index = 0; index < limit && items.length < limit; index++) {
      for (const { items: group } of groups) {
        if (group[index]) items.push({ ...group[index], rank: items.length + 1 });
        if (items.length === limit) break;
      }
    }
    return { source: "preferences", model: null, items };
  }
  if (preferences.categorySlug && categorySlugs.length && !categorySlugs.includes(preferences.categorySlug)) return null;
  const products = await prisma.product.findMany({
    where: { isActive: true, ...(preferences.categorySlug ? { category: { slug: preferences.categorySlug } } : categorySlugs.length ? { category: { slug: { in: categorySlugs } } } : {}),
      ...((preferences.budgetMin !== undefined || preferences.budgetMax !== undefined) ? { price: { ...(preferences.budgetMin !== undefined ? { gte: preferences.budgetMin } : {}), ...(preferences.budgetMax !== undefined ? { lte: preferences.budgetMax } : {}) } } : {}),
    }, include: preferenceProductInclude,
  });
  return { source: "preferences", model: null, items: rankPreferenceProducts(products, preferences, limit) };
};
