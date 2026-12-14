"use client";

import Link from "next/link";
import { useStore } from "@/components/store";
import { CartLineRow } from "@/components/cart-line-row";
import { ButtonLink, Container, EmptyState } from "@/components/ui";
import { AccountSidebar } from "@/components/account-sidebar";
import { money } from "@/lib/format";

export default function CartPage() {
  const { user, ready, cartLoading, lines, subtotal, stepQuantity, removeLine } =
    useStore();
  const busy = !ready || (cartLoading && lines.length === 0);

  return (
    <Container className="grid min-h-[calc(100svh-14rem)] items-start gap-6 py-8 sm:py-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:py-16 xl:grid-cols-[260px_minmax(0,1fr)] xl:gap-10">
      <AccountSidebar />

      <div
        className={
          lines.length > 0
            ? "grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-10"
            : "min-w-0"
        }
      >
        <section aria-labelledby="cart-heading" className="min-w-0">
          <h1 id="cart-heading" className="mb-4 text-xl font-semibold sm:text-2xl">
            Giỏ của bạn
          </h1>
          {busy ? (
            <p className="text-muted">Đang tải giỏ hàng...</p>
          ) : lines.length === 0 ? (
            <EmptyState
              title="Giỏ hàng đang trống"
              text="Thêm vài món gear phù hợp để bắt đầu. Giỏ của khách sẽ được đồng bộ khi bạn đăng nhập."
              href="/san-pham"
              cta="Xem sản phẩm"
            />
          ) : (
            <div>
              {lines.map((line) => (
                <CartLineRow
                  key={line.productId}
                  line={line}
                  onStep={stepQuantity}
                  onRemove={removeLine}
                />
              ))}
            </div>
          )}
        </section>

        {lines.length > 0 ? (
          <section
            aria-labelledby="summary-heading"
            className="h-fit rounded-card border border-line bg-bg p-4 sm:p-6 lg:sticky lg:top-24"
          >
            <h2 id="summary-heading" className="mb-4 text-lg font-semibold">
              Thanh toán
            </h2>
            <p className="flex items-center justify-between gap-4 py-1.5 text-sm">
              <span className="text-muted">Tạm tính</span>
              <span className="tabular-nums">{money(subtotal)}</span>
            </p>
            <p className="flex items-center justify-between gap-4 border-t border-line py-3 font-semibold">
              <span>Tổng cộng</span>
              <span className="tabular-nums">{money(subtotal)}</span>
            </p>
            <p className="text-xs text-muted">
              Giá đã bao gồm thuế. Phí ship chọn ở bước thanh toán.
            </p>

            <div className="mt-4 space-y-3">
              <ButtonLink href="/thanh-toan" size="lg" className="w-full">
                Thanh toán
              </ButtonLink>
              <ButtonLink href="/san-pham" variant="ghost" className="w-full">
                Tiếp tục mua hàng
              </ButtonLink>
            </div>

            {!user ? (
              <p className="mt-4 text-sm text-muted">
                Giỏ đang lưu trên trình duyệt này.{" "}
                <Link href="/dang-nhap?next=/gio-hang" className="text-accent hover:underline">
                  Đăng nhập
                </Link>{" "}
                để đồng bộ và đặt hàng.
              </p>
            ) : null}

            <ul className="mt-5 space-y-1.5 border-t border-line pt-4 text-xs text-muted">
              <li>Thanh toán khi nhận hàng</li>
              <li>Kiểm tra hàng trước khi nhận</li>
              <li>Hỗ trợ đổi trả 7 ngày</li>
            </ul>
          </section>
        ) : null}
      </div>
    </Container>
  );
}
