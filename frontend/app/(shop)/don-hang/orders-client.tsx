"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Order } from "@/lib/types";
import { dateTime, money, ORDER_STATUS_LABELS, resolveImage } from "@/lib/format";
import { useStore } from "@/components/store";
import { Container, EmptyState } from "@/components/ui";
import { AccountSidebar } from "@/components/account-sidebar";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-accent-soft text-accent",
  confirmed: "bg-accent-soft text-accent",
  shipping: "bg-accent-soft text-accent",
  delivered: "bg-subtle text-ink",
  cancelled: "bg-subtle text-danger",
};

function OrderCard({
  order,
  onCancel,
}: {
  order: Order;
  onCancel: (id: number) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const statusLabel = ORDER_STATUS_LABELS[order.status] ?? order.status;
  return (
    <article className="rounded-card border border-line bg-bg p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2 className="font-semibold">Đơn #{order.id}</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[order.status] ?? "bg-subtle"}`}
        >
          {statusLabel}
        </span>
        <span className="w-full text-xs text-muted sm:ml-auto sm:w-auto sm:text-sm">
          {dateTime(order.createdAt)}
        </span>
      </div>
      <ul className="mt-4 space-y-2.5">
        {order.items.map((item) => {
          const image = resolveImage(item.product?.imageUrl);
          return (
            <li key={item.id} className="flex items-center gap-3 text-sm">
              <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-btn bg-subtle">
                {image ? (
                  <Image src={image} unoptimized={image.startsWith("http:")} alt="" width={48} height={48} className="size-full object-cover" />
                ) : null}
              </span>
              <span className="min-w-0 flex-1 break-words">
                {item.product?.name ?? "Sản phẩm"}
                <span className="text-muted"> × {item.quantity}</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                {money(Number(item.price) * item.quantity)}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5 text-xs text-muted sm:text-sm">
          {order.shippingMethod?.name ? (
            <p className="font-medium text-ink">{order.shippingMethod.name}</p>
          ) : null}
          <p className="break-words">{order.shippingAddress}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
          {order.status === "pending" ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onCancel(order.id);
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex h-9 items-center rounded-btn border border-line px-3 text-xs font-medium text-danger transition-colors hover:border-danger/40 hover:bg-danger/5 disabled:opacity-50"
            >
              {busy ? "Đang huỷ..." : "Huỷ đơn"}
            </button>
          ) : null}
          <span className="font-semibold tabular-nums">Tổng {money(order.totalAmount)}</span>
        </div>
      </div>
    </article>
  );
}

export default function OrdersPage() {
  const { user, ready, toast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api.orders({ limit: 20 });
      setOrders(data.items);
      setMessage(null);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Không tải được đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    queueMicrotask(() => {
      if (user) void load();
      else setLoading(false);
    });
  }, [ready, user, load]);

  const cancel = async (id: number) => {
    try {
      await api.cancelOrder(id);
      toast("Đã huỷ đơn hàng.");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Không huỷ được đơn.");
    }
  };

  return (
    <Container className="grid min-h-[calc(100svh-14rem)] items-start gap-6 py-8 sm:py-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:py-16 xl:grid-cols-[260px_minmax(0,1fr)] xl:gap-10">
      <AccountSidebar />

      <section aria-labelledby="orders-heading" className="min-w-0">
        <h1 id="orders-heading" className="mb-4 text-xl font-semibold sm:text-2xl">
          Lịch sử đơn hàng
        </h1>
        {!ready || loading ? (
          <p className="text-muted">Đang tải...</p>
        ) : !user ? (
          <EmptyState
            title="Đăng nhập để xem đơn hàng"
            text="Đơn hàng của bạn sẽ được lưu và theo dõi trong tài khoản Gear Shop."
            href="/dang-nhap?next=/don-hang"
            cta="Đăng nhập"
          />
        ) : message ? (
          <p role="alert" className="text-danger">
            {message}
          </p>
        ) : orders.length === 0 ? (
          <EmptyState
            title="Chưa có đơn hàng nào"
            text="Khi bạn đặt gear, đơn hàng sẽ xuất hiện ở đây để theo dõi trạng thái."
            href="/san-pham"
            cta="Xem sản phẩm"
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} onCancel={cancel} />
            ))}
          </div>
        )}
      </section>
    </Container>
  );
}
