import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Product } from "@/lib/types";
import { catalogApi, ApiError } from "@/lib/api";
import { getStorefrontRecommendations } from "@/lib/home-data";
import { money, resolveImage } from "@/lib/format";
import { Container, Rating, ColorDot, Skeleton } from "@/components/ui";
import { CategoryArt } from "@/components/category-art";
import { AddToCart } from "@/components/add-to-cart";
import { ProductCard } from "@/components/product-card";
import { ProductViewTracker } from "@/components/product-view-tracker";
import { ProductReviews } from "@/components/product-reviews";

const DETAIL_LABELS: Record<string, string> = {
  connectivity: "Kết nối",
  handOrientation: "Kiểu cầm",
  weightG: "Trọng lượng",
  pollingRateHz: "Polling rate",
  switchType: "Loại switch",
  sensor: "Cảm biến",
  layout: "Layout",
  hasRapidTrigger: "Rapid trigger",
  hasHotswap: "Hot-swap",
  supportMacos: "Hỗ trợ macOS",
  switch: "Switch",
  headphoneType: "Kiểu tai nghe",
  hasMic: "Có micro",
  hasAnc: "Chống ồn",
  setupCategory: "Loại",
  maxLoadKg: "Tải trọng",
  padType: "Chất liệu",
  mouseControl: "Kiểu di chuột",
  speed: "Tốc độ",
  surface: "Bề mặt",
  base: "Đế",
  size: "Kích thước",
};

const VALUE_LABELS: Record<string, string> = {
  wired: "Có dây",
  wireless: "Không dây",
  tri_mode: "3 chế độ",
  wired_3_5mm: "Jack 3.5mm",
  "wired_3.5mm": "Jack 3.5mm",
  wireless_2_4g: "Không dây 2.4GHz",
  "wireless_2.4g": "Không dây 2.4GHz",
  bluetooth: "Bluetooth",
  symmetrical: "Đối xứng",
  ergonomic: "Công thái học",
  in_ear: "Nhét tai",
  over_ear: "Chụp tai",
  on_ear: "On-ear",
  soundcard: "Soundcard",
  chair: "Ghế",
  desk: "Bàn",
  arm: "Arm màn hình",
  accessory: "Phụ kiện",
  true: "Có",
  false: "Không",
};

const IGNORED_KEYS = new Set(["id", "productId", "createdAt"]);

function formatSpecValue(key: string, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") return value ? "Có" : "Không";
  if (key === "weightG") return `${value} g`;
  if (key === "pollingRateHz") return `${value} Hz`;
  if (key === "maxLoadKg") return `${value} kg`;
  return VALUE_LABELS[String(value)] ?? String(value);
}

async function getProduct(id: number) {
  try {
    return await catalogApi.product(id);
  } catch (error) {
    if (error instanceof ApiError && error.httpStatus === 404) return null;
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(Number(id)).catch(() => null);
  return { title: product ? product.name : "Chi tiết sản phẩm" };
}

async function ProductDetail({ product }: { product: Product }) {
  // ML tắt vẫn có fallback ở server; nếu cả hai lỗi thì bỏ qua khối này.
  const [similarResult, bundles, ratingSummary, categorySpecs] = await Promise.all([
    catalogApi.similar(product.id, 18).catch(() => null),
    catalogApi
      .bundles(product.id, 8)
      .then((data) => data.items)
      .catch(() => []),
    catalogApi.ratingSummary(product.id).catch(() => null),
    catalogApi.categorySpecs(product.categoryId).catch(() => []),
  ]);

  const dynamicLabels: Record<string, string> = {};
  const dynamicValueLabels: Record<string, string> = {};
  for (const spec of categorySpecs) {
    dynamicLabels[spec.key] = spec.label;
    if (Array.isArray(spec.options)) {
      for (const opt of spec.options) {
        dynamicValueLabels[opt.value] = opt.label;
      }
    }
  }

  // Nhiều mã hàng có thể cùng mẫu và màu. Giữ ứng viên xếp hạng cao nhất.
  const variant = (item: Product) =>
    JSON.stringify([item.brandId, item.name.trim().toLowerCase(), item.color?.trim().toLowerCase()]);
  const seen = new Set([variant(product)]);
  const similar = (similarResult?.items ?? []).filter((item) => {
    const key = variant(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 6);
  const similarDescription = similarResult?.source === "ml"
    ? "Chọn theo nhóm sản phẩm và thông số gần với mẫu bạn đang xem."
    : "Cùng danh mục hoặc thương hiệu, ưu tiên điểm đánh giá cao.";
  let bottomDescription = "Những món thường xuất hiện cùng sản phẩm này trong đơn hàng hoặc bộ phụ kiện cửa hàng gợi ý.";
  let bottomItems = bundles;
  let bottomHeading = "Thường mua kèm";

  if (bottomItems.length === 0) {
    const recommendations = await getStorefrontRecommendations().catch(() => null);
    if (recommendations?.items.length) {
      const excludedIds = new Set([product.id, ...similar.map((item) => item.id)]);
      bottomItems = recommendations.items
        .filter((item) => !excludedIds.has(item.id))
        .slice(0, 8);
      if (bottomItems.length > 0) {
        bottomDescription = recommendations.description;
        bottomHeading =
          recommendations.title === "Gợi ý cho bạn" ? "Gợi ý cho bạn" : "Gợi ý sản phẩm";
      }
    }
  }

  const image = resolveImage(product.imageUrl);
  const available = product.stockQuantity > 0;
  const specs = Object.entries(product.detail ?? {})
    .filter(([key]) => !IGNORED_KEYS.has(key))
    .map(([key, value]) => {
      const formatted =
        typeof value === "string" && dynamicValueLabels[value]
          ? dynamicValueLabels[value]
          : formatSpecValue(key, value);
      return [key, formatted] as const;
    })
    .filter((entry): entry is readonly [string, string] => entry[1] !== null);

  return (
    <>
      <ProductViewTracker productId={product.id} />
      <Container className="py-6 sm:py-8">
        <section className="grid grid-cols-1 items-start gap-6 sm:gap-8 lg:grid-cols-2 lg:items-stretch lg:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_19rem]" aria-labelledby="product-name">
          <div className="relative flex aspect-[4/3] min-w-0 items-center justify-center overflow-hidden rounded-card border border-line bg-bg lg:col-start-1 lg:row-start-1 lg:aspect-auto lg:h-full lg:min-h-[420px]">
            {image ? (
              <Image
                src={image}
                unoptimized={image.startsWith("http:")}
                alt={product.name}
                fill
                sizes="(min-width: 1280px) 40vw, (min-width: 1024px) 50vw, 100vw"
                priority
                className="object-contain p-4 sm:p-6"
              />
            ) : (
              <CategoryArt slug={product.category?.slug} className="size-24 text-muted sm:size-28" />
            )}
          </div>

          <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-start-1">
            {product.brand?.name ? (
              <p className="text-sm font-medium text-muted">{product.brand.name}</p>
            ) : null}
            <h1 id="product-name" className="text-2xl font-bold leading-tight break-words sm:text-3xl lg:text-4xl">
              {product.name}
            </h1>
            <Link href="#danh-gia" className="inline-block text-sm text-muted hover:text-accent">
              {ratingSummary?.ratingCount ? <Rating value={ratingSummary.rating} count={ratingSummary.ratingCount} /> : "Chưa có đánh giá"}
            </Link>
            <p className="border-b border-line pb-4 text-2xl font-bold text-ink tabular-nums sm:text-3xl">
              {money(product.price)}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {available ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-3 py-1 text-sm font-medium text-danger">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-danger" />
                  Chỉ còn {product.stockQuantity} sản phẩm
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-danger/10 px-3 py-1 text-sm font-medium text-danger">
                  Hết hàng
                </span>
              )}
              <ColorDot color={product.color} />
            </div>

            <AddToCart product={product} />

            <div className="rounded-card bg-subtle px-4 pt-4 pb-1">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4 shrink-0 text-accent"
                  aria-hidden="true"
                >
                  <path d="M20.6 12.6 12 4H4v8l8.6 8.6a2 2 0 0 0 2.8 0l5.2-5.2a2 2 0 0 0 0-2.8Z" />
                  <circle cx="7.5" cy="7.5" r="1" />
                </svg>
                Chính sách &amp; quyền lợi
              </h2>
              <ul className="divide-y divide-line">
                <li>
                  <Link
                    href="/giao-hang"
                    className="flex items-center justify-between gap-3 py-2.5 text-sm font-medium text-ink hover:text-accent"
                  >
                    <span>Xem thời gian và phí giao hàng</span>
                    <span aria-hidden="true" className="shrink-0">→</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/doi-tra-bao-hanh"
                    className="flex items-center justify-between gap-3 py-2.5 text-sm font-medium text-ink hover:text-accent"
                  >
                    <span>Đổi trả 7 ngày, bảo hành chính hãng</span>
                    <span aria-hidden="true" className="shrink-0">→</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/lien-he"
                    className="flex items-center justify-between gap-3 py-2.5 text-sm font-medium text-ink hover:text-accent"
                  >
                    <span>Hỗ trợ &amp; tư vấn</span>
                    <span aria-hidden="true" className="shrink-0">→</span>
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="min-w-0 self-start lg:col-start-2 lg:row-start-2">
            <ProductReviews key={product.id} productId={product.id} initialSummary={ratingSummary} />
          </div>

          {specs.length > 0 ? (
            <div className="min-w-0 self-start rounded-card border border-line bg-bg p-4 sm:p-6 lg:col-start-1 lg:row-start-2">
              <h2 className="mb-4 text-lg font-semibold text-ink sm:text-xl">Thông số kỹ thuật</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Thông số kỹ thuật</caption>
                  <tbody>
                    {specs.map(([key, value]) => (
                      <tr key={key} className="border-b border-line last:border-0">
                        <th scope="row" className="w-2/5 py-3 pr-4 text-left align-top font-medium text-muted break-words">
                          {dynamicLabels[key] ?? DETAIL_LABELS[key] ?? key}
                        </th>
                        <td className="py-3 align-top font-medium text-ink break-words">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {similar.length > 0 ? (
            <aside aria-labelledby="similar-heading" className="min-w-0 space-y-4 lg:col-span-2 xl:col-span-1 xl:col-start-3 xl:row-span-2 xl:row-start-1">
              <h2 id="similar-heading" className="text-lg font-semibold text-ink">
                Sản phẩm tương tự
              </h2>
              <p className="text-sm text-muted">{similarDescription}</p>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1">
                {similar.map((item) => {
                  const thumb = resolveImage(item.imageUrl);
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/san-pham/${item.id}`}
                        className="group flex items-center gap-3 rounded-card border border-line bg-bg p-2.5 transition-colors hover:border-accent/40"
                      >
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-btn bg-subtle">
                          {thumb ? (
                            <Image
                              src={thumb}
                              unoptimized={thumb.startsWith("http:")}
                              alt={item.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          ) : (
                            <CategoryArt
                              slug={item.category?.slug}
                              className="absolute inset-0 m-auto size-7 text-muted"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink group-hover:text-accent">
                            {item.name}{item.color ? ` · ${item.color}` : ""}
                          </p>
                          <p className="text-sm font-semibold tabular-nums text-ink">
                            {money(item.price)}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </aside>
          ) : null}
        </section>

        {bottomItems.length > 0 ? (
          <section className="mt-10 border-t border-line pt-8 sm:mt-12 sm:pt-10" aria-labelledby="bundles-heading">
            <h2 id="bundles-heading" className="mb-1 text-lg font-bold text-ink sm:text-xl">
              {bottomHeading}
            </h2>
            <p className="mb-5 text-sm text-muted">{bottomDescription}</p>
            <ul className="grid grid-flow-col auto-cols-[min(74vw,230px)] gap-4 overflow-x-auto scrollbar-hover pb-4 sm:auto-cols-[250px] md:auto-cols-[calc((100%-2*1rem)/3)] lg:auto-cols-[calc((100%-3*1.5rem)/4)] lg:gap-6">
              {bottomItems.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </ul>
          </section>
        ) : null}
      </Container>
    </>
  );
}

export default async function ProductDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const numericId = Number(id);
  // notFound() phải chạy ngoài Suspense — bên trong boundary nó revert cả segment về trang trắng.
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();

  const product = await getProduct(numericId);
  if (!product) notFound();

  return (
    <Suspense
      fallback={
        <Container className="py-6 sm:py-8">
          <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_19rem]">
            <Skeleton className="aspect-[4/3] w-full" />
            <div className="space-y-4">
              <Skeleton className="h-4 w-full max-w-24" />
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-8 w-full max-w-40" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </Container>
      }
    >
      <ProductDetail product={product} />
    </Suspense>
  );
}
