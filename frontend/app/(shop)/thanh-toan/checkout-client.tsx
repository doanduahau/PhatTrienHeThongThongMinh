"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import type { CheckoutPaymentMethod, ShippingMethod } from "@/lib/types";
import { useStore } from "@/components/store";
import { Button, ButtonLink, Container, EmptyState } from "@/components/ui";
import { money, PAYMENT_METHOD_LABELS } from "@/lib/format";

const paymentOptions: { method: CheckoutPaymentMethod; description: string }[] = [
  { method: "cod", description: "Thanh toán cho đơn vị vận chuyển khi nhận hàng." },
  { method: "momo", description: "Thanh toán trên cổng MoMo. Đơn hàng tự cập nhật khi MoMo xác nhận." },
  { method: "vnpay", description: "Thanh toán thử qua cổng VNPAY Sandbox." },
  { method: "vietqr", description: "Quét mã theo đơn bằng ứng dụng ngân hàng." },
];

export default function CheckoutClient() {
  const router = useRouter();
  const { user, lines, subtotal, refreshCart, toast } = useStore();
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [methodId, setMethodId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("cod");
  const [availablePayments, setAvailablePayments] = useState<CheckoutPaymentMethod[]>(["cod"]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const gateway = paymentMethod === "momo" ? { name: "MoMo", start: api.startMomo }
    : paymentMethod === "vnpay" ? { name: "VNPAY", start: api.startVnpay } : null;

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(async () => {
      void api.paymentInfo().then(({ methods }) => {
        if (!cancelled) setAvailablePayments(methods);
      }).catch(() => {});
      try {
        const all = await api.shippingMethods();
        if (cancelled) return;
        const active = all.filter((method) => method.isActive);
        setMethods(active);
        setMethodId(active[0]?.id ?? null);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Không tải được phương thức vận chuyển.");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const fee = methods.find((method) => method.id === methodId)?.fee ?? 0;
  const loggedIn = Boolean(user);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    setBusy(true);
    try {
      const order = await api.checkout({
        shippingMethodId: data.get("shippingMethodId")?.toString() ?? "",
        shippingAddress: data.get("shippingAddress")?.toString().trim() ?? "",
        shippingPhone: data.get("shippingPhone")?.toString().trim() ?? "",
        paymentMethod,
      });
      toast(`Đã đặt đơn ${order.code ?? `#${order.id}`}.`);
      void refreshCart();
      if (gateway) {
        try {
          const { payUrl } = await gateway.start(order.id);
          window.location.assign(payUrl);
          return;
        } catch {
          toast(`Đơn đã được lưu. Bạn có thể mở lại ${gateway.name} từ trang đơn hàng.`);
        }
      }
      router.push(paymentMethod === "cod" ? "/don-hang" : `/don-hang?order=${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đặt hàng thất bại.");
      setBusy(false);
    }
  };

  return (
    <Container className="py-8 sm:py-10 lg:py-12">
      {lines.length === 0 ? (
        <EmptyState
          title="Giỏ hàng đang trống"
          text="Thêm sản phẩm vào giỏ trước khi thanh toán."
          href="/san-pham"
          cta="Xem sản phẩm"
        />
      ) : (
        <>
          <h1 className="mb-6 text-xl font-bold sm:text-2xl">Thanh toán</h1>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0">
              {!loggedIn ? (
                <section className="rounded-card border border-line bg-bg p-4 sm:p-6">
                  <h2 className="text-lg font-semibold">Đăng nhập để đặt hàng</h2>
                  <p className="mt-2 text-sm text-muted sm:text-base">
                    Giỏ đang lưu trên trình duyệt này sẽ được đồng bộ vào tài khoản sau khi bạn đăng nhập.
                  </p>
                  <ButtonLink
                    href="/dang-nhap?next=/thanh-toan"
                    className="mt-4 w-full sm:w-auto"
                  >
                    Đăng nhập
                  </ButtonLink>
                </section>
              ) : (
                <form
                  onSubmit={submit}
                  className="space-y-6 rounded-card border border-line bg-bg p-4 sm:p-6"
                >
                  <fieldset className="space-y-3">
                    <legend className="text-sm font-medium">Phương thức vận chuyển</legend>
                    {error && methods.length === 0 ? (
                      <p role="alert" className="text-sm text-danger">
                        {error}
                      </p>
                    ) : methods.length === 0 ? (
                      <p className="text-sm text-muted">Đang tải phương thức vận chuyển...</p>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {methods.map((method) => {
                          const selected = methodId === method.id;
                          return (
                            <label
                              key={method.id}
                              className={`flex cursor-pointer items-start gap-3 rounded-card border p-3.5 text-sm transition-colors ${
                                selected
                                  ? "border-accent bg-accent-soft/60"
                                  : "border-line bg-bg hover:border-ink/30"
                              }`}
                            >
                              <input
                                type="radio"
                                name="shippingMethodId"
                                value={method.id}
                                checked={selected}
                                required
                                onChange={() => setMethodId(method.id)}
                                className="mt-0.5 size-4 shrink-0 accent-accent"
                              />
                              <span className="min-w-0 flex-1 space-y-0.5">
                                <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                  <span className="font-medium text-ink">{method.name}</span>
                                  <span className="shrink-0 font-semibold tabular-nums text-accent">
                                    {money(method.fee)}
                                  </span>
                                </span>
                                {method.estimatedDays ? (
                                  <span className="block text-xs text-muted">
                                    Dự kiến {method.estimatedDays}
                                  </span>
                                ) : null}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </fieldset>

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="shippingAddress" className="mb-1 block text-sm font-medium">
                        Địa chỉ giao hàng
                      </label>
                      <input
                        id="shippingAddress"
                        name="shippingAddress"
                        type="text"
                        autoComplete="street-address"
                        required
                        minLength={5}
                        maxLength={255}
                        defaultValue={user?.address ?? ""}
                        placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành..."
                        className="h-11 w-full min-w-0 rounded-btn border border-line bg-bg px-3 text-sm focus:border-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="shippingPhone" className="mb-1 block text-sm font-medium">
                        Số điện thoại
                      </label>
                      <input
                        id="shippingPhone"
                        name="shippingPhone"
                        type="tel"
                        autoComplete="tel"
                        required
                        pattern="[0-9+\s.\-]{8,20}"
                        placeholder="Ví dụ: 0904 135 321"
                        className="h-11 w-full min-w-0 rounded-btn border border-line bg-bg px-3 text-sm focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  <fieldset className="space-y-2" disabled={busy}>
                    <legend className="text-sm font-medium">Phương thức thanh toán</legend>
                    {paymentOptions.filter(({ method }) => availablePayments.includes(method)).map(({ method, description }) => (
                        <label key={method} className={`flex cursor-pointer items-start gap-3 rounded-card border p-3.5 text-sm ${
                          paymentMethod === method ? "border-accent bg-accent-soft/60" : "border-line"
                        }`}>
                          <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method}
                            onChange={() => setPaymentMethod(method)} className="mt-0.5 size-4 shrink-0 accent-accent" />
                          <span>
                            <span className="block font-medium text-ink">{PAYMENT_METHOD_LABELS[method]}</span>
                            <span className="text-xs text-muted">{description}</span>
                          </span>
                        </label>
                    ))}
                  </fieldset>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={busy || methods.length === 0}
                    className="w-full"
                  >
                    {busy ? "Đang xử lý..." : gateway ? `Đặt hàng và thanh toán ${gateway.name}` : "Đặt hàng"}
                  </Button>
                  {error && methods.length > 0 ? (
                    <p role="alert" className="text-sm text-danger">
                      {error}
                    </p>
                  ) : null}
                </form>
              )}
            </div>

            <section
              aria-labelledby="summary-heading"
              className="h-fit rounded-card border border-line bg-bg p-4 sm:p-6 lg:sticky lg:top-24"
            >
              <h2 id="summary-heading" className="mb-4 text-lg font-semibold">
                Đơn hàng
              </h2>
              <ul className="mb-4 space-y-2.5 text-sm">
                {lines.map((line) => (
                  <li key={line.productId} className="flex items-start justify-between gap-3">
                    <span className="min-w-0 break-words">
                      {line.name}
                      <span className="text-muted"> × {line.quantity}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">{money(line.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <p className="flex items-center justify-between gap-4 border-t border-line py-2 text-sm">
                <span className="text-muted">Tạm tính</span>
                <span className="tabular-nums">{money(subtotal)}</span>
              </p>
              <p className="flex items-center justify-between gap-4 py-1.5 text-sm">
                <span className="text-muted">Phí vận chuyển</span>
                <span className="tabular-nums">{loggedIn ? money(fee) : "Tính sau"}</span>
              </p>
              <p className="flex items-center justify-between gap-4 border-t border-line py-3 font-semibold">
                <span>Tổng cộng</span>
                <span className="tabular-nums">{money(subtotal + (loggedIn ? fee : 0))}</span>
              </p>
              <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs text-muted">
                <li>{PAYMENT_METHOD_LABELS[paymentMethod]}</li>
                <li>Kiểm tra hàng trước khi nhận</li>
                <li>Hỗ trợ đổi trả 7 ngày</li>
              </ul>
            </section>
          </div>
        </>
      )}
    </Container>
  );
}
