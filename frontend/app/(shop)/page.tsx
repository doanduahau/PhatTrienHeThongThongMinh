import { Suspense } from "react";
import { connection } from "next/server";
import { getHomeData } from "@/lib/home-data";
import { Container, SectionHeader, ProductGridSkeleton, ButtonLink } from "@/components/ui";
import { ProductGrid } from "@/components/product-card";
import { CategoryCarousel } from "@/components/category-carousel";
import { HeroSlideshow } from "@/components/hero";
import { SmartSearchBand } from "@/components/smart-search";
import { resolveImage } from "@/lib/format";
import { ForYouSection } from "@/components/for-you";

/** Cam kết — chỉ mô tả điều hệ thống thật sự làm được, không có số liệu tự đặt. */
const TRUST_ITEMS = [
  {
    title: "Giao hàng linh hoạt",
    text: "Tiêu chuẩn, nhanh hoặc hoả tốc theo từng đơn.",
    icon: (
      <>
        <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" />
        <circle cx="7" cy="18" r="2" />
        <circle cx="18" cy="18" r="2" />
      </>
    ),
  },
  {
    title: "Thanh toán khi nhận",
    text: "COD hoặc chuyển khoản, chọn ngay lúc đặt hàng.",
    icon: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18" />
      </>
    ),
  },
  {
    title: "Thông số ghi rõ",
    text: "Bảng thông số chi tiết cho từng sản phẩm.",
    icon: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  },
  {
    title: "Đồng bộ giỏ hàng",
    text: "Giỏ khách giữ trên máy, đăng nhập để đồng bộ.",
    icon: (
      <>
        <path d="M4 9a8 8 0 0 1 13.5-3.5L19 7.5M19 15a8 8 0 0 1-13.5 3.5L5 16.5" />
        <path d="M19 3.5v4h-4M5 20.5v-4h4" />
      </>
    ),
  },
];

function StaticHero() {
  return (
    <section className="bg-ink pb-12 text-bg lg:pb-16">
      <Container className="pt-[124px] lg:pt-[148px]">
        <h1 className="max-w-4xl text-3xl font-bold sm:text-display">
          Gear gọn, chuẩn gu cho góc máy chơi game.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-bg/75 sm:text-lead">
          Chuột, bàn phím, tai nghe và ghế với thông số ghi rõ cho từng sản phẩm.
        </p>
        <div className="mt-7">
          <ButtonLink href="/san-pham">Xem sản phẩm</ButtonLink>
        </div>
      </Container>
    </section>
  );
}

async function HomeContent() {
  await connection();
  const { recommendations, featuredProducts: featured, featuredDescription, categories } = await getHomeData();
  const { items, title } = recommendations;
  const heroProducts = (items.length >= 5 ? items : [...items, ...featured]).filter((product, index, products) => products.findIndex((candidate) => candidate.id === product.id) === index).slice(0, 5);
  const heroIds = new Set(heroProducts.map((product) => product.id));
  const featuredProducts = featured.filter((product) => !heroIds.has(product.id)).slice(0, 8);
  const shownIds = new Set([...heroProducts, ...featuredProducts].map((product) => product.id));
  const recommendedProducts = items.filter((product) => !shownIds.has(product.id)).slice(0, 8);

  const searchSlides = items.flatMap((product) => {
    const image = resolveImage(product.imageUrl);
    return image ? [{ image, name: product.name, href: `/san-pham/${product.id}` }] : [];
  }).slice(0, 5);

  return (
    <>
      {heroProducts.length > 0 ? (
        <HeroSlideshow
          key={heroProducts.map((product) => product.id).join(",")}
          products={heroProducts}
        />
      ) : (
        <StaticHero />
      )}

      <CategoryCarousel categories={categories} />

      {featuredProducts.length > 0 ? (
        <section className="bg-subtle py-10 sm:py-12 lg:py-16" aria-labelledby="featured-heading">
          <Container>
            <SectionHeader
              id="featured-heading"
              title="Gear nổi bật"
              description={featuredDescription}
              href="/san-pham"
              linkLabel="Xem tất cả sản phẩm"
            />
            <ProductGrid
              products={featuredProducts}
              className="grid-flow-col auto-cols-[min(74vw,230px)] sm:auto-cols-[250px] md:auto-cols-[calc((100%-2*1rem)/3)] lg:auto-cols-[calc((100%-3*1.5rem)/4)] overflow-x-auto scrollbar-hover pb-4"
            />
          </Container>
        </section>
      ) : null}

      <SmartSearchBand items={searchSlides} title={title} />

      <section className="py-10 sm:py-12 lg:py-16" aria-label="Cam kết dịch vụ">
        <Container className="grid gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <article key={item.title} className="flex gap-4">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-7 shrink-0 text-ink"
                aria-hidden="true"
              >
                {item.icon}
              </svg>
              <div className="min-w-0">
                <h3 className="text-h3 font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted">{item.text}</p>
              </div>
            </article>
          ))}
        </Container>
      </section>

      <ForYouSection products={recommendedProducts} title={title} description={recommendations.description} />
    </>
  );
}

function HomeSkeleton() {
  return (
    <Container className="space-y-10 pb-10 pt-[124px]">
      <div className="h-72 animate-pulse rounded-card bg-subtle sm:h-80" />
      <ProductGridSkeleton />
    </Container>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
