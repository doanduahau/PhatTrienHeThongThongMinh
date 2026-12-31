import { cache } from "react";
import { cookies } from "next/headers";
import { catalogApi } from "@/lib/api";
import { pickPrimary } from "@/lib/nav-data";
import { beFetch, COOKIE_NAME } from "@/lib/server-auth";
import type { FeaturedList } from "@/lib/types";

const RECOMMENDATION_LIMIT = 50;

function explainRecommendations(source: string) {
  switch (source) {
    case "preferences":
      return "Dựa trên sở thích bạn đã lưu trong Thông tin cá nhân.";
    case "ml":
      return "Các sản phẩm có đặc điểm gần với những món bạn đã xem trong 30 ngày qua.";
    default:
      return "Ưu tiên các sản phẩm được đánh giá cao trong cửa hàng.";
  }
}

export const getStorefrontRecommendations = cache(async (slug = "") => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (token) {
    try {
      const { res, payload } = await beFetch("recommendations/for-you", {
        token,
        query: `?${new URLSearchParams({ limit: String(RECOMMENDATION_LIMIT), ...(slug ? { slug } : {}) })}`,
      });
      const data: FeaturedList | undefined = res.ok ? payload.data : undefined;
      if (data && (data.items.length || data.source === "preferences")) {
        return {
          items: data.items,
          description: explainRecommendations(data.source),
          title: ["ml", "preferences"].includes(data.source) ? "Gợi ý cho bạn" : "Gợi ý mua sắm",
        };
      }
    } catch {
      // Fallback sang catalogApi bên dưới khi backend tạm thời chưa sẵn sàng.
    }
  }

  const catalog = await catalogApi
    .products({ slug, sort: "rating_desc", limit: RECOMMENDATION_LIMIT })
    .catch(() => null);
  return { items: catalog?.items ?? [], title: "Gợi ý mua sắm", description: explainRecommendations("catalog") };
});

export async function getHomeData() {
  const [recommendations, featured, categories] = await Promise.all([
    getStorefrontRecommendations(),
    catalogApi.featured(12).catch(() => null),
    catalogApi.categories().catch(() => []),
  ]);

  return {
    recommendations,
    featuredProducts: featured?.items ?? [],
    featuredDescription: featured?.source === "ml"
      ? "Xếp hạng theo đánh giá, lượt bán và lựa chọn của cửa hàng."
      : "Các sản phẩm có điểm đánh giá cao nhất trong cửa hàng.",
    categories: pickPrimary(categories),
  };
}
