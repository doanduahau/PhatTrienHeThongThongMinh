"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { AdminOrder, Pagination } from "@/lib/types";
import { dateTime, money, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { useStore } from "@/components/store";
import { Button } from "@/components/ui";
import {
  Cell,
  ErrorNote,
  Modal,
  PageHeader,
  Pager,
  Pill,
  Row,
  Select,
  Table,
  TextInput,
  Toolbar,
  errorMessage,
} from "@/components/admin/ui";

const STATUS_TONE: Record<string, "ok" | "neutral" | "bad"> = {
  pending: "ok",
  confirmed: "ok",
  shipping: "ok",
  delivered: "neutral",
  cancelled: "bad",
};

/** Cùng bảng chuyển trạng thái với ALLOWED_TRANSITIONS trong business service. */
const NEXT_STATUS: Record<string, { value: string; label: string }[]> = {
  pending: [
    { value: "confirmed", label: "Xác nhận" },
    { value: "cancelled", label: "Huỷ đơn" },
  ],
  confirmed: [
    { value: "shipping", label: "Bắt đầu giao" },
    { value: "cancelled", label: "Huỷ đơn" },
  ],
  shipping: [{ value: "delivered", label: "Giao xong" }],
  delivered: [],
  cancelled: [],
};

const PAYMENT_METHODS = ["cod", "vietqr", "momo", "vnpay"] as const;

type Filters = { q: string; status: string; from: string; to: string; paymentMethod: string; paymentStatus: string };

const EMPTY_FILTERS: Filters = { q: "", status: "", from: "", to: "", paymentMethod: "", paymentStatus: "" };

const listOrders = ({ q, ...filters }: Filters, page: number) =>
  api.admin.orders({ ...filters, search: q, page, limit: 20 });

export default function AdminOrdersClient() {
  const { toast } = useStore();
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);
  const isVietQr = detailOrder?.paymentMethod === "vietqr";
  const gateway = detailOrder?.paymentMethod === "momo" ? "MoMo"
    : detailOrder?.paymentMethod === "vnpay" ? "VNPAY" : null;
  const isLegacyMomoTransfer = detailOrder?.paymentMethod === "momo_transfer";
  const isOnline = gateway !== null || isVietQr || isLegacyMomoTransfer;

  const load = useCallback(async (filters: Filters, nextPage: number) => {
    setLoading(true);
    try {
      const data = await listOrders(filters, nextPage);
      setOrders(data.items);
      setPagination(data.pagination);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Không tải được đơn hàng."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load(applied, page));
  }, [load, applied, page]);

  const updateFilter = (patch: Partial<Filters>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      setApplied(next);
      setPage(1);
      return next;
    });
  };

  const handleSearchChange = (q: string) => {
    setDraft((prev) => ({ ...prev, q }));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setApplied((prev) => (prev.q === draft.q ? prev : { ...prev, q: draft.q }));
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [draft.q]);

  const patch = async (order: AdminOrder, run: () => Promise<unknown>, message: string) => {
    setBusyId(order.id);
    try {
      await run();
      toast(message);
      const data = await listOrders(applied, page);
      setOrders(data.items);
      setPagination(data.pagination);
      setDetailOrder((prev) => (prev?.id === order.id ? data.items.find((o) => o.id === order.id) ?? null : prev));
    } catch (err) {
      toast(errorMessage(err, "Không cập nhật được đơn hàng."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-label="Danh sách đơn hàng">
      <PageHeader title={pagination ? `${pagination.total} đơn hàng` : "Đang tải..."} />

      <Toolbar
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <div className="w-full min-w-0 sm:min-w-[220px] sm:flex-1">
          <label htmlFor="q" className="mb-1 block text-sm font-medium">
            Tìm đơn
          </label>
          <TextInput
            id="q"
            name="q"
            value={draft.q}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Mã đơn, khách hàng hoặc số điện thoại..."
          />
        </div>
        <div className="w-full sm:w-40">
          <label htmlFor="status" className="mb-1 block text-sm font-medium">
            Trạng thái
          </label>
          <Select
            id="status"
            name="status"
            value={draft.status}
            onChange={(event) => updateFilter({ status: event.target.value })}
          >
            <option value="">Tất cả</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full min-w-0 sm:w-40">
          <label htmlFor="from" className="mb-1 block text-sm font-medium">
            Từ ngày
          </label>
          <TextInput
            id="from"
            name="from"
            type="date"
            value={draft.from}
            onChange={(event) => updateFilter({ from: event.target.value })}
          />
        </div>
        <div className="w-full min-w-0 sm:w-40">
          <label htmlFor="to" className="mb-1 block text-sm font-medium">
            Đến ngày
          </label>
          <TextInput
            id="to"
            name="to"
            type="date"
            value={draft.to}
            onChange={(event) => updateFilter({ to: event.target.value })}
          />
        </div>
        <div className="w-full sm:w-44">
          <label htmlFor="paymentMethod" className="mb-1 block text-sm font-medium">Phương thức</label>
          <Select id="paymentMethod" value={draft.paymentMethod}
            onChange={(event) => updateFilter({ paymentMethod: event.target.value })}>
            <option value="">Tất cả</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>{PAYMENT_METHOD_LABELS[method]}</option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-36">
          <label htmlFor="paymentStatus" className="mb-1 block text-sm font-medium">Thanh toán</label>
          <Select id="paymentStatus" value={draft.paymentStatus}
            onChange={(event) => updateFilter({ paymentStatus: event.target.value })}>
            <option value="">Tất cả</option>
            <option value="unpaid">Chưa thu</option>
            <option value="paid">Đã thu</option>
          </Select>
        </div>
        {Object.values(applied).some(Boolean) ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="w-full sm:w-auto"
            onClick={() => {
              setDraft(EMPTY_FILTERS);
              setApplied(EMPTY_FILTERS);
              setPage(1);
            }}
          >
            Xoá lọc
          </Button>
        ) : null}
      </Toolbar>

      <ErrorNote message={error} />

      <div>
        {loading ? (
          <p className="text-muted">Đang tải...</p>
        ) : orders.length === 0 ? (
          <p className="rounded-card border border-line bg-bg px-4 py-10 text-center text-muted">
            Không có đơn hàng nào khớp bộ lọc.
          </p>
        ) : (
          <Table
            head={["Đơn", "Khách hàng", "Sản phẩm", "Giao hàng", "Tổng", "Trạng thái", "Thanh toán", "Chi tiết"]}
            minWidth="min-w-[960px]"
          >
            {orders.map((order) => (
              <Row key={order.id}>
                <Cell>
                  <p className="font-medium">{order.code}</p>
                  <p className="text-xs text-muted">{dateTime(order.createdAt)}</p>
                </Cell>
                <Cell>
                  <p>{order.user?.username ?? "—"}</p>
                  <p className="text-xs text-muted">{order.user?.email}</p>
                </Cell>
                <Cell className="max-w-72">
                  <ul className="space-y-0.5">
                    {order.items.slice(0, 2).map((item) => (
                      <li key={item.id} className="truncate">
                        {item.product?.name ?? "Sản phẩm"} × {item.quantity}
                      </li>
                    ))}
                    {order.items.length > 2 ? (
                      <li className="text-xs text-muted">+{order.items.length - 2} món</li>
                    ) : null}
                  </ul>
                </Cell>
                <Cell className="max-w-64 text-xs text-muted">
                  <p className="truncate">{order.shippingAddress}</p>
                  <p>{order.shippingPhone}</p>
                  <p>{order.shippingMethod?.name}</p>
                </Cell>
                <Cell className="font-medium tabular-nums whitespace-nowrap">
                  {money(order.totalAmount)}
                </Cell>
                <Cell className="whitespace-nowrap">
                  <Pill tone={STATUS_TONE[order.status] ?? "neutral"}>
                    {ORDER_STATUS_LABELS[order.status] ?? order.status}
                  </Pill>
                </Cell>
                <Cell className="space-y-1">
                  <p className="text-xs text-muted">
                    {order.paymentMethod ? PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod : "—"}
                  </p>
                  <p>
                    <Pill tone={order.paymentStatus === "paid" ? "ok" : "bad"}>
                      {order.paymentStatus === "paid" ? "Đã thu" : "Chưa thu"}
                    </Pill>
                  </p>
                </Cell>
                <Cell className="whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setDetailOrder(order)}
                    className="rounded-btn border border-line px-3 py-1.5 text-xs font-medium hover:bg-subtle transition-colors"
                  >
                    Chi tiết
                  </button>
                </Cell>
              </Row>
            ))}
          </Table>
        )}
      </div>

      {detailOrder ? (
        <Modal
          title={`Chi tiết đơn ${detailOrder.code}`}
          className="max-w-2xl"
          onClose={() => setDetailOrder(null)}
        >
          <div className="space-y-5 text-sm sm:space-y-6">
            {/* Header info */}
            <div className="grid gap-3 rounded-card border border-line bg-subtle/50 p-3 sm:grid-cols-2 sm:p-4">
              <div className="min-w-0">
                <p className="text-xs text-muted">Khách hàng</p>
                <p className="font-medium text-ink">{detailOrder.user?.username ?? "Khách lẻ"}</p>
                <p className="break-words text-xs text-muted">{detailOrder.user?.email}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted">Ngày đặt</p>
                <p className="font-medium text-ink">{dateTime(detailOrder.createdAt)}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted">Địa chỉ nhận hàng</p>
                <p className="break-words font-medium text-ink">{detailOrder.shippingAddress}</p>
                <p className="text-xs text-muted">SĐT: {detailOrder.shippingPhone}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted">Phương thức vận chuyển</p>
                <p className="font-medium text-ink">{detailOrder.shippingMethod?.name ?? "Giao hàng tiêu chuẩn"}</p>
                <p className="text-xs text-muted">
                  Phí ship: {money(detailOrder.shippingMethod?.fee ?? 0)}
                </p>
              </div>
            </div>

            {/* Trạng thái hiện tại */}
            <div className="flex flex-col gap-3 rounded-card border border-line p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-muted">Trạng thái đơn:</span>
                  <Pill tone={STATUS_TONE[detailOrder.status] ?? "neutral"}>
                    {ORDER_STATUS_LABELS[detailOrder.status] ?? detailOrder.status}
                  </Pill>
                </div>
                {detailOrder.paymentMethod ? (
                  <p className="text-sm text-muted">{PAYMENT_METHOD_LABELS[detailOrder.paymentMethod] ?? detailOrder.paymentMethod}</p>
                ) : null}
                <div className="flex items-center gap-2">
                  <span className="text-muted">Thanh toán:</span>
                  <Pill tone={detailOrder.paymentStatus === "paid" ? "ok" : "bad"}>
                    {detailOrder.paymentStatus === "paid" ? "Đã thu" : "Chưa thu"}
                  </Pill>
                </div>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-muted">Tổng thanh toán: </span>
                <span className="text-lg font-bold text-accent tabular-nums">
                  {money(detailOrder.totalAmount)}
                </span>
              </div>
            </div>
            {detailOrder.paymentReference ? (
              <p className="text-sm text-muted">Mã giao dịch <strong className="text-ink">{detailOrder.paymentReference}</strong></p>
            ) : null}
            {isOnline && detailOrder.status === "cancelled" && detailOrder.paymentStatus === "paid" ? (
              <p className="text-sm text-danger">Đơn đã hủy có khoản thanh toán. Cần đối soát để xử lý hoàn tiền.</p>
            ) : null}

            {/* Danh sách sản phẩm */}
            <div>
              <h3 className="mb-2 font-semibold text-ink">Sản phẩm trong đơn ({detailOrder.items.length})</h3>
              <div className="divide-y divide-line rounded-card border border-line bg-bg">
                {detailOrder.items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-3 p-3 sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{item.product?.name ?? "Sản phẩm"}</p>
                      <p className="text-xs text-muted">
                        Đơn giá: {money(item.price)} × {item.quantity}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-ink">
                      {money(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Các nút thao tác chuyển trạng thái */}
            <div className="border-t border-line pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                Thao tác đơn hàng
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                {NEXT_STATUS[detailOrder.status]?.filter(next => !isOnline ||
                  (next.value !== "cancelled" || detailOrder.paymentStatus !== "paid") &&
                  (next.value !== "shipping" || detailOrder.paymentStatus === "paid"),
                ).map((next) => (
                  <button
                    key={next.value}
                    type="button"
                    disabled={busyId === detailOrder.id}
                    onClick={() =>
                      patch(
                        detailOrder,
                        () => api.admin.setOrderStatus(detailOrder.id, next.value),
                        next.value === "cancelled"
                          ? `Đã huỷ ${detailOrder.code} và hoàn kho.`
                          : `Đã chuyển ${detailOrder.code} sang "${next.label}".`,
                      )
                    }
                    className={`w-full rounded-btn border border-line px-3.5 py-2 text-sm font-medium transition-colors hover:bg-subtle disabled:opacity-50 sm:w-auto ${
                      next.value === "cancelled" ? "border-danger/30 text-danger hover:bg-danger/10" : "bg-bg text-ink"
                    }`}
                  >
                    Chuyển sang: {next.label}
                  </button>
                ))}

                {detailOrder.paymentStatus !== "paid" && detailOrder.status !== "cancelled" && !isOnline ? (
                  <button
                    type="button"
                    disabled={busyId === detailOrder.id}
                    onClick={() =>
                      patch(
                        detailOrder,
                        () => api.admin.setOrderPayment(detailOrder.id, "paid"),
                        `Đã xác nhận thu tiền ${detailOrder.code}.`,
                      )
                    }
                    className="w-full rounded-btn bg-accent px-3.5 py-2 text-sm font-medium text-accent-text transition-opacity hover:opacity-90 disabled:opacity-50 sm:w-auto"
                  >
                    Xác nhận đã thu tiền
                  </button>
                ) : null}

                {!NEXT_STATUS[detailOrder.status]?.length && (detailOrder.paymentStatus === "paid" || (!isVietQr && detailOrder.status === "cancelled")) ? (
                  <span className="text-xs text-muted">Đơn hàng đã hoàn tất hoặc đã huỷ, không còn thao tác khả dụng.</span>
                ) : null}
              </div>
              {gateway && detailOrder.paymentStatus !== "paid" && detailOrder.status !== "cancelled" ? (
                <p className="mt-2 text-sm text-muted">Đang chờ thông báo thanh toán từ {gateway}.</p>
              ) : null}
              {isLegacyMomoTransfer && detailOrder.paymentStatus !== "paid" ? (
                <p className="mt-2 text-sm text-muted">Phương thức chuyển tiền MoMo đã ngừng hỗ trợ.</p>
              ) : null}
              {isVietQr && detailOrder.paymentStatus !== "paid" ? (
                <form key={detailOrder.id} className="mt-4 space-y-3" onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  void patch(detailOrder, () => api.admin.setOrderPayment(detailOrder.id, "paid", {
                    transferContent: String(data.get("transferContent") ?? ""),
                    amount: Number(data.get("amount")),
                    reference: String(data.get("reference") ?? ""),
                  }), `Đã đối soát thanh toán ${detailOrder.code}.`);
                }}>
                  <p className="text-sm text-muted">
                    Đối chiếu sao kê ngân hàng. Nội dung dự kiến <strong className="text-ink">{detailOrder.code.replaceAll("-", "").toUpperCase()}</strong>.
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <label className="space-y-1 text-xs font-medium">
                      Nội dung đã nhận
                      <TextInput name="transferContent" required maxLength={100} />
                    </label>
                    <label className="space-y-1 text-xs font-medium">
                      Số tiền đã nhận (đ)
                      <TextInput name="amount" type="number" required min={1} step={1} />
                    </label>
                    <label className="space-y-1 text-xs font-medium">
                      Mã giao dịch
                      <TextInput name="reference" required maxLength={100} />
                    </label>
                  </div>
                  <Button type="submit" disabled={busyId === detailOrder.id}>Xác nhận đã nhận tiền</Button>
                </form>
              ) : null}
            </div>
          </div>
        </Modal>
      ) : null}

      {pagination ? (
        <Pager pagination={pagination} busy={loading} onPage={(next) => setPage(next)} />
      ) : null}
    </section>
  );
}
