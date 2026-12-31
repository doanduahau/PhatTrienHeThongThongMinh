import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/lib/types";
import { money, resolveImage } from "@/lib/format";
import { ColorDot, Rating } from "./ui";
import { CategoryArt } from "./category-art";
import { QuickAdd } from "./quick-add";

/**
 * Ảnh + tên + giá. Toàn bộ card là một link (pseudo-element phủ hết card),
 * nút thêm nhanh nằm ngoài link nên vẫn bấm được.
 */
export function ProductCard({ product, openInNewTab = false }: { product: Product; openInNewTab?: boolean }) {
  const image = resolveImage(product.imageUrl);
  // List API chỉ trả `isInStock`; chi tiết mới có `stockQuantity` → thiếu số lượng thì vẫn còn hàng.
  const out =
    product.isInStock === false ||
    (product.stockQuantity != null && product.stockQuantity <= 0);
  return (
    <li className="relative list-none">
      <Link
        href={`/san-pham/${product.id}`}
        target={openInNewTab ? "_blank" : undefined}
        rel={openInNewTab ? "noopener noreferrer" : undefined}
        className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-bg transition-colors after:absolute after:inset-0 after:content-[''] hover:border-accent/40"
      >
        <div className="relative aspect-[3/2] w-full overflow-hidden bg-subtle">
          {image ? (
            <Image
              src={image}
              unoptimized={image.startsWith("http:")}
              alt={product.name}
              fill
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 360px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-accent-soft to-subtle">
              <CategoryArt slug={product.category?.slug} className="size-14 text-accent sm:size-16" />
              <span className="max-w-full truncate px-3 text-xs font-semibold tracking-wide text-muted">
                {product.brand?.name}
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
          <p className="text-xs text-muted">
            {product.category?.name ?? product.brand?.name ?? "Gear Shop"}
          </p>
          <p className="text-sm font-medium leading-snug break-words group-hover:text-accent sm:text-base">
            {product.name}
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2">
            <span className="text-sm font-semibold tabular-nums sm:text-base">{money(product.price)}</span>
            <Rating value={product.rating} count={product.ratingCount} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <ColorDot color={product.color} />
            <span className={`text-xs ${out ? "text-danger" : "text-muted"}`}>
              {out ? "Hết hàng" : "Còn hàng"}
            </span>
          </div>
        </div>
      </Link>
      <QuickAdd product={product} className="absolute right-2.5 top-2.5 z-10 sm:right-3 sm:top-3" />
    </li>
  );
}

export function ProductGrid({
  products,
  className,
  openInNewTab = false,
}: {
  products: Product[];
  className?: string;
  openInNewTab?: boolean;
}) {
  const layoutClass =
    className ?? "grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4";
  return (
    <ul className={`grid gap-3 sm:gap-4 lg:gap-6 ${layoutClass}`}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} openInNewTab={openInNewTab} />
      ))}
    </ul>
  );
}
