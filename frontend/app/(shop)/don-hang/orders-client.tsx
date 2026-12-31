"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Order, VietQrPayment } from "@/lib/types";
import { dateTime, money, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, resolveImage } from "@/lib/format";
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
  focused,
  onCancel,
}: {
  order: Order;
  focused: boolean;
  onCancel: (id: number) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [showQr, setShowQr] = useState(focused);
  const [qr, setQr] = useState<VietQrPayment | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const statusLabel = ORDER_STATUS_LABELS[order.status] ?? order.status;
  const paid = order.paymentStatus === "paid";
  const canPay = !paid && order.status !== "cancelled";
  const isMomoTransfer = order.paymentMethod === "momo_transfer";
  const gateway = order.paymentMethod === "momo" ? { name: "MoMo", start: api.startMomo }
    : order.paymentMethod === "vnpay" ? { name: "VNPAY", start: api.startVnpay } : null;
  const isOnline = isMomoTransfer || gateway !== null || order.paymentMethod === "vietqr";
  const needQr = showQr && canPay && order.paymentMethod === "vietqr" && !qr;

  useEffect(() => {
    if (!needQr) return;
    let current = true;
    api.vietQr(order.id).then((result) => {
      if (current) setQr(result);
    }).catch((error: unknown) => {
      if (current) setPaymentError(error instanceof Error ? error.message : "Không tải được mã VietQR.");
    });
    return () => { current = false; };
  }, [needQr, order.id]);

  const openPayment = async () => {
    if (!gateway) return;
    setBusy(true);
    setPaymentError(null);
    try {
      const { payUrl } = await gateway.start(order.id);
      window.location.assign(payUrl);
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : `Không mở được ${gateway.name}.`);
      setBusy(false);
    }
  };

  return (
    <article className="rounded-card border border-line bg-bg p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2 className="font-semibold">Đơn {order.code ?? `#${order.id}`}</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[order.status] ?? "bg-subtle"}`}
        >
          {statusLabel}
        </span>
        <span className="w-full text-xs text-muted sm:ml-auto sm:w-auto sm:text-sm">
          {dateTime(order.createdAt)}
        </span>
      </div>
      {order.paymentMethod ? (
        <p className="mt-2 text-sm text-muted">
          {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod} · {paid ? "Đã thanh toán" : "Chưa thanh toán"}
        </p>
      ) : null}
      {isOnline && paid && order.status === "cancelled" ? (
        <p className="mt-2 text-sm text-danger">Đơn đã hủy có khoản thanh toán. Vui lòng liên hệ cửa hàng để đối soát.</p>
      ) : null}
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
          {canPay && gateway ? (
            <button type="button" disabled={busy} onClick={() => void openPayment()}
              className="h-9 rounded-btn bg-accent px-3 text-xs font-medium text-accent-text disabled:opacity-50">
              {busy ? `Đang mở ${gateway.name}...` : `Thanh toán bằng ${gateway.name}`}
            </button>
          ) : null}
          {canPay && order.paymentMethod === "vietqr" ? (
            <button type="button" aria-expanded={showQr} onClick={() => {
              setShowQr(!showQr);
              setPaymentError(null);
            }} className="h-9 rounded-btn bg-accent px-3 text-xs font-medium text-accent-text">
              {showQr ? "Ẩn mã VietQR" : "Hiện mã VietQR"}
            </button>
          ) : null}
          {order.status === "pending" && !(paid && isOnline) ? (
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
      {paymentError ? <p role="alert" className="mt-3 text-sm text-danger">{paymentError}</p> : null}
      {canPay && isMomoTransfer ? (
        <p className="mt-3 text-sm text-muted">Phương thức chuyển tiền MoMo đã ngừng hỗ trợ. Vui lòng liên hệ cửa hàng về đơn này.</p>
      ) : null}
      {showQr && canPay && order.paymentMethod === "vietqr" ? (
        <section aria-label="Thông tin chuyển khoản VietQR" className="mt-3 rounded-card border border-line p-3 sm:p-4">
          {qr ? (
            <div className="flex flex-wrap items-start gap-4">
              <Image src={qr.qrUrl} alt="Mã VietQR thanh toán theo đơn" width={160} height={160}
                unoptimized referrerPolicy="no-referrer" />
              <div className="space-y-2 text-sm">
                <p>Ngân hàng <strong>{qr.bankName}</strong></p>
                <p>Chủ tài khoản <strong>{qr.holder}</strong></p>
                <p>Số tài khoản <strong className="select-all tabular-nums">{qr.account}</strong></p>
                <p>Số tiền <strong className="tabular-nums">{money(qr.amount)}</strong></p>
                <p>Nội dung chuyển khoản <strong className="select-all">{qr.transferContent}</strong></p>
                <p className="text-muted">Giữ nguyên số tiền và nội dung để cửa hàng đối soát.</p>
              </div>
            </div>
          ) : !paymentError ? <p className="text-sm text-muted">Đang tải mã VietQR...</p> : null}
        </section>
      ) : null}
    </article>
  );
}

export default function OrdersPage({ focusedOrderId }: { focusedOrderId: number | null }) {
  const { user, ready, toast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api.orders({ limit: 20 });
      const focusedOrder = focusedOrderId
        ? data.items.find(order => order.id === focusedOrderId) ?? await api.order(focusedOrderId).catch(() => null)
        : null;
      setOrders(focusedOrder ? [focusedOrder, ...data.items.filter(order => order.id !== focusedOrderId)] : data.items);
      setMessage(null);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Không tải được đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, [focusedOrderId]);

  useEffect(() => {
    if (!ready) return;
    queueMicrotask(() => {
      if (user) void load();
      else setLoading(false);
    });
  }, [ready, user, load]);

  const focusedOrder = orders.find(order => order.id === focusedOrderId);
  const awaitingGateway = (focusedOrder?.paymentMethod === "momo" || focusedOrder?.paymentMethod === "vnpay")
    && focusedOrder.paymentStatus === "unpaid" && focusedOrder.status !== "cancelled";

  useEffect(() => {
    if (!user || !awaitingGateway || !focusedOrderId) return;
    let active = true;
    let timeout: ReturnType<typeof setTimeout>;
    let attempts = 0;

    const refreshPayment = async () => {
      attempts += 1;
      try {
        const updated = await api.order(focusedOrderId);
        if (!active) return;
        setOrders(current => current.map(order => order.id === updated.id ? updated : order));
        if (updated.paymentStatus === "paid" || updated.status === "cancelled") return;
      } catch {
        // Có thể thử lại nếu lần đọc trạng thái này gặp lỗi mạng.
      }
      if (active && attempts < 15) timeout = setTimeout(refreshPayment, 2000);
    };

    timeout = setTimeout(refreshPayment, 2000);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [user, awaitingGateway, focusedOrderId]);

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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 id="orders-heading" className="text-xl font-semibold sm:text-2xl">Lịch sử đơn hàng</h1>
          {user && orders.length > 0 ? (
            <button type="button" onClick={() => void load()} className="rounded-btn border border-line px-3 py-1.5 text-sm">
              Cập nhật trạng thái
            </button>
          ) : null}
        </div>
        {!ready || loading ? (
          <p className="text-muted">Đang tải...</p>
        ) : !user ? (
          <EmptyState
            title="Đăng nhập để xem đơn hàng"
            text="Đơn hàng của bạn sẽ được lưu và theo dõi trong tài khoản Gear Shop."
            href={`/dang-nhap?next=${encodeURIComponent(focusedOrderId ? `/don-hang?order=${focusedOrderId}` : "/don-hang")}`}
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
              <OrderCard key={`${order.id}-${order.id === focusedOrderId}`} order={order} focused={order.id === focusedOrderId} onCancel={cancel} />
            ))}
          </div>
        )}
      </section>
    </Container>
  );
}
