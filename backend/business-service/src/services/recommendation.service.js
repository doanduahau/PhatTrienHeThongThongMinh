import { prisma } from "../clients/prisma.client.js";
import { mlClient } from "../clients/ml.client.js";
import { notFound } from "../utils/AppError.js";
import { getPreferences, getPreferenceRecommendations } from "./preference.service.js";

/**
 * Tầng nghiệp vụ gợi ý:
 * - ML chỉ trả product_id + score.
 * - Backend hydrate giá/tồn kho/ảnh từ DB để dữ liệu luôn mới.
 * - Nếu ML lỗi/timeout, luôn có fallback bằng Prisma; không làm sập API.
 */

const productInclude = {
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true } },
};

const ML_META_KEYS = ["score", "rank", "confidence", "lift", "support"];

const toMeta = (item) => {
  const meta = {};
  for (const key of ML_META_KEYS) {
    if (item[key] !== undefined && item[key] !== null) {
      meta[key] = Number(item[key]);
    }
  }
  return meta;
};

const decorate = (product, meta = {}) => ({
  ...product,
  isInStock: product.stockQuantity > 0,
  ...meta,
});

/** Gắn dữ liệu sản phẩm thật vào danh sách product_id ML trả về, giữ nguyên thứ tự.
 * Model có thể còn nhắc tới hàng đã ngưng bán -> lọc ở đây để không lộ ra storefront. */
const hydrateScoredItems = async (items = []) => {
  const ids = [
    ...new Set(
      items
        .map((item) => Number(item.product_id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  if (ids.length === 0) return [];

  const products = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    include: productInclude,
  });
  const byId = new Map(products.map((product) => [product.id, product]));

  return items.flatMap((item) => {
    const product = byId.get(Number(item.product_id));
    return product ? [decorate(product, toMeta(item))] : [];
  });
};

const fallbackFeatured = async (categoryId, limit, categorySlugs = []) => {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(categoryId ? { categoryId } : {}),
      ...(categorySlugs.length ? { category: { slug: { in: categorySlugs } } } : {}),
    },
    orderBy: [{ rating: "desc" }, { id: "asc" }],
    take: limit,
    include: productInclude,
  });
  return products.map((product, index) => decorate(product, { rank: index + 1, score: 0 }));
};

/** Sản phẩm tương tự (KNN). Fallback: cùng danh mục hoặc cùng hãng, rating cao. */
export const getSimilarProducts = async (productId, limit = 8) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: productInclude,
  });
  if (!product) throw notFound("Không tồn tại sản phẩm!");

  const response = await mlClient.similarProducts(productId, limit);
  let items = response?.items?.length ? await hydrateScoredItems(response.items) : [];

  if (items.length === 0) {
    const fallbackRows = await prisma.product.findMany({
      where: {
        isActive: true,
        id: { not: productId },
        OR: [{ categoryId: product.categoryId }, { brandId: product.brandId }],
      },
      orderBy: [{ rating: "desc" }, { id: "asc" }],
      take: limit,
      include: productInclude,
    });
    items = fallbackRows.map((row, index) => decorate(row, { rank: index + 1, score: 0 }));
    return { source: "fallback", model: null, items };
  }

  return { source: "ml", model: response.model ?? null, items };
};

/** Gợi ý sản phẩm thường mua kèm theo một sản phẩm (FP-Growth). */
export const getProductBundles = async (productId, limit = 4) => {
  const target = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, categoryId: true },
  });
  if (!target) throw notFound("Không tồn tại sản phẩm!");

  const response = await mlClient.bundles([productId], limit);
  const items = response?.items?.length ? await hydrateScoredItems(response.items) : [];

  return { source: "ml", model: response?.model ?? null, items };
};

/** Gợi ý mua kèm theo giỏ hàng (FP-Growth). */
export const getCartSuggestions = async (userId, limit = 6) => {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: true },
  });
  const cartProductIds = cart?.items.map((item) => item.productId) ?? [];

  if (cartProductIds.length === 0) {
    return { source: "fallback", reason: "empty_cart", model: null, items: await fallbackFeatured(undefined, limit) };
  }

  const response = await mlClient.bundles(cartProductIds, limit);
  let items = response?.items?.length ? await hydrateScoredItems(response.items) : [];

  if (items.length === 0) {
    const cartProducts = await prisma.product.findMany({
      where: { id: { in: cartProductIds } },
      select: { categoryId: true },
    });
    const categoryIds = [...new Set(cartProducts.map((row) => row.categoryId))];

    const candidates = await prisma.product.findMany({
      where: {
        isActive: true,
        id: { notIn: cartProductIds },
        ...(categoryIds.length ? { categoryId: { in: categoryIds } } : {}),
      },
      select: { id: true },
    });
    for (let i = candidates.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const pickedIds = candidates.slice(0, limit).map((c) => c.id);
    const fallbackRows = pickedIds.length
      ? await prisma.product.findMany({
          where: { id: { in: pickedIds } },
          include: productInclude,
        })
      : [];
    const byId = new Map(fallbackRows.map((row) => [row.id, row]));
    items = pickedIds
      .map((id) => byId.get(id))
      .filter(Boolean)
      .map((row, index) => decorate(row, { rank: index + 1, score: 0 }));
    return { source: "fallback", reason: "no_rules", model: null, items };
  }

  return { source: "ml", model: response.model ?? null, items };
};

/** Gợi ý cá nhân hóa (Cosine + K-Means). Cold-start -> featured. */
export const getForYou = async (userId, limit = 8, categorySlugs = []) => {
  const { preferences } = await getPreferences(userId);
  const hasPreferences = Boolean(preferences.categorySlug || preferences.budgetMin !== undefined || preferences.budgetMax !== undefined);
  // Match ML's live-history window, avoiding a model request for a new account.
  const recentView = await prisma.productView.findFirst({
    where: { userId, updatedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }, select: { id: true },
  });
  if (!recentView) {
    const result = hasPreferences ? await getPreferenceRecommendations(preferences, limit, categorySlugs) : null;
    return result ?? { source: "fallback", reason: "no_preferences", model: null, items: await fallbackFeatured(undefined, limit, categorySlugs) };
  }
  const response = await mlClient.personalized(userId, limit, categorySlugs);

  if (response && !response.cold_start && response.items?.length) {
    const hydrated = await hydrateScoredItems(response.items);
    const items = categorySlugs.length
      ? hydrated.filter((product) => categorySlugs.includes(product.category?.slug))
      : hydrated;
    if (items.length > 0) return { source: "ml", model: response.model ?? null, items };
  }

  const preferred = hasPreferences ? await getPreferenceRecommendations(preferences, limit, categorySlugs) : null;
  if (preferred) return preferred;
  return {
    source: "fallback",
    reason: response?.cold_start ? "cold_start" : "ml_unavailable",
    model: null,
    items: await fallbackFeatured(undefined, limit, categorySlugs),
  };
};

/** Sản phẩm nổi bật. ML xếp hạng trước, lỗi thì backend tự xếp theo rating. */
export const getFeaturedProducts = async (categoryId, limit = 10) => {
  const response = await mlClient.featured(categoryId, limit);
  if (response?.items?.length) {
    const items = await hydrateScoredItems(response.items);
    if (items.length > 0) {
      return { source: "ml", model: response.model ?? null, items };
    }
  }

  return { source: "fallback", model: null, items: await fallbackFeatured(categoryId, limit) };
};

/** Trạng thái dịch vụ gợi ý. */
export const getMlStatus = async () => {
  const health = await mlClient.health();
  return {
    online: Boolean(health),
    detail: health,
  };
};
