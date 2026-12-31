import type { Product } from "@/lib/types";
import { Container, SectionHeader } from "./ui";
import { ProductGrid } from "./product-card";

export function ForYouSection({ products, title, description }: {
  products: Product[];
  title: string;
  description: string;
}) {
  if (products.length === 0) return null;

  return (
    <section className="bg-subtle py-10 sm:py-12 lg:py-16" aria-labelledby="for-you-heading">
      <Container>
        <SectionHeader
          id="for-you-heading"
          title={title}
          description={description}
          href="/san-pham"
          linkLabel="Xem tất cả sản phẩm"
        />
        <ProductGrid
          products={products}
          className="grid-flow-col auto-cols-[min(74vw,230px)] sm:auto-cols-[250px] md:auto-cols-[calc((100%-2*1rem)/3)] lg:auto-cols-[calc((100%-3*1.5rem)/4)] overflow-x-auto scrollbar-hover pb-4"
        />
      </Container>
    </section>
  );
}
