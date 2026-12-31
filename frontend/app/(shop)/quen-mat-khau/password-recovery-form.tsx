"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, Container } from "@/components/ui";
import { api } from "@/lib/api";

const fieldClass = "h-11 w-full min-w-0 rounded-btn border border-line bg-bg px-3 text-sm focus:border-accent focus:outline-none";

export default function PasswordRecoveryForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    setError("");
    if (token && password !== fields.get("confirmation")) {
      setError("Hai mật khẩu chưa khớp.");
      return;
    }
    setBusy(true);
    try {
      if (token) await api.resetPassword(token, password);
      else await api.forgotPassword(String(fields.get("email") ?? "").trim());
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không xử lý được yêu cầu. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container className="flex min-h-[calc(100svh-14rem)] items-center py-8 sm:py-12">
      <section className="mx-auto w-full max-w-md space-y-5 rounded-card border border-line bg-bg p-5 sm:p-8">
        <h1 className="text-xl font-bold sm:text-2xl">{token ? "Đặt lại mật khẩu" : "Quên mật khẩu"}</h1>
        {done ? (
          <p role="status" className="text-sm text-muted">
            {token
              ? "Bạn đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới."
              : "Nếu email này đã được đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu."}
          </p>
        ) : (
          <form className="space-y-4" onSubmit={submit}>
            {token ? (
              <>
                <label className="block space-y-1 text-sm font-medium">
                  <span>Mật khẩu mới</span>
                  <input name="password" type="password" autoComplete="new-password" required minLength={6} maxLength={72} className={fieldClass} />
                </label>
                <label className="block space-y-1 text-sm font-medium">
                  <span>Nhập lại mật khẩu</span>
                  <input name="confirmation" type="password" autoComplete="new-password" required minLength={6} maxLength={72} className={fieldClass} />
                </label>
              </>
            ) : (
              <label className="block space-y-1 text-sm font-medium">
                <span>Email đã đăng ký</span>
                <input name="email" type="email" autoComplete="email" required maxLength={100} className={fieldClass} />
              </label>
            )}
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Đang xử lý…" : token ? "Lưu mật khẩu mới" : "Gửi liên kết qua email"}
            </Button>
          </form>
        )}
        <Link href="/dang-nhap" className="inline-block text-sm font-medium text-accent hover:underline">Về trang đăng nhập</Link>
        {token && !done && (
          <Link href="/quen-mat-khau" className="block text-sm font-medium text-accent hover:underline">Yêu cầu liên kết mới</Link>
        )}
      </section>
    </Container>
  );
}
