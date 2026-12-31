"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ErrorNote, PageHeader, Pill, Select, TextInput, errorMessage } from "@/components/admin/ui";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import type { PaymentSettings } from "@/lib/types";

export default function PaymentSettingsClient() {
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    void api.admin.paymentSettings()
      .then((data) => { if (active) setSettings(data); })
      .catch((err) => { if (active) setError(errorMessage(err, "Không tải được cấu hình thanh toán.")); });
    return () => { active = false; };
  }, []);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings || busy) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const { vietQrRecipient } = settings;
      setSettings(await api.admin.savePaymentSettings({ vietQrRecipient }));
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err, "Không lưu được cấu hình thanh toán."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-w-0" aria-label="Cấu hình thanh toán">
      <PageHeader title="Cấu hình thanh toán" />
      <ErrorNote message={error} />
      {settings ? (
        <form onSubmit={save} onChange={() => setSaved(false)}>
          <fieldset disabled={busy} className="min-w-0 disabled:opacity-70">
            <legend className="sr-only">Phương thức thanh toán</legend>
            <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-bg p-4 sm:p-5 xl:col-span-2">
                <h2 className="text-sm font-semibold">Thanh toán khi nhận hàng (COD)</h2>
                <Pill tone="ok">Luôn bật</Pill>
              </div>

              <section className="min-w-0 space-y-4 rounded-card border border-line bg-bg p-4 sm:p-5" aria-labelledby="vietqr-settings">
                <h2 id="vietqr-settings" className="text-sm font-semibold">VietQR</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block min-w-0 space-y-1 text-sm font-medium">
                    <span>Tên chủ tài khoản</span>
                    <TextInput value={settings.vietQrRecipient.holder} maxLength={100}
                      onChange={(event) => setSettings({
                        ...settings, vietQrRecipient: { ...settings.vietQrRecipient, holder: event.target.value },
                      })} />
                  </label>
                  <label className="block min-w-0 space-y-1 text-sm font-medium">
                    <span>Ngân hàng</span>
                    <Select value={settings.vietQrRecipient.bankCode}
                      onChange={(event) => setSettings({
                        ...settings, vietQrRecipient: { ...settings.vietQrRecipient, bankCode: event.target.value },
                      })}>
                      <option value="">Chọn ngân hàng</option>
                      {settings.banks.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                    </Select>
                  </label>
                  <label className="block min-w-0 space-y-1 text-sm font-medium">
                    <span>Số tài khoản</span>
                    <TextInput value={settings.vietQrRecipient.account} inputMode="numeric" pattern="[0-9]*" maxLength={19}
                      onChange={(event) => setSettings({
                        ...settings, vietQrRecipient: { ...settings.vietQrRecipient, account: event.target.value },
                      })} />
                  </label>
                </div>
              </section>

              <section className="min-w-0 space-y-4 rounded-card border border-line bg-bg p-4 sm:p-5" aria-labelledby="momo-settings">
                <h2 id="momo-settings" className="text-sm font-semibold">MoMo</h2>
                <p className="text-sm text-muted">Đơn mới thanh toán qua cổng MoMo và tự cập nhật khi MoMo xác nhận. Kết nối MoMo được thiết lập ở máy chủ.</p>
              </section>

              <section className="min-w-0 space-y-4 rounded-card border border-line bg-bg p-4 sm:p-5" aria-labelledby="vnpay-settings">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="vnpay-settings" className="text-sm font-semibold">VNPAY Sandbox</h2>
                  <Pill tone={settings.vnpayConfigured ? "ok" : "neutral"}>
                    {settings.vnpayConfigured ? "Đã cấu hình" : "Chưa cấu hình"}
                  </Pill>
                </div>
                <p className="text-sm text-muted">Thiết lập VNPAY Sandbox trên máy chủ để mở thanh toán thử ở cửa hàng.</p>
              </section>

              <div className="flex flex-wrap items-center gap-3 xl:col-span-2">
                <Button type="submit" disabled={busy}>{busy ? "Đang lưu…" : "Lưu cấu hình"}</Button>
                <span role="status" className="text-sm text-muted">{saved ? "Đã lưu cấu hình." : ""}</span>
              </div>
            </div>
          </fieldset>
        </form>
      ) : error ? null : (
        <p className="text-sm text-muted">Đang tải cấu hình…</p>
      )}
    </section>
  );
}
