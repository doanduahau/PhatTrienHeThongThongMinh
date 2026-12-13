"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useStore } from "@/components/store";
import { Button, ButtonLink, Container, EmptyState } from "@/components/ui";
import { AccountSidebar } from "@/components/account-sidebar";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";
import { hasPreferenceChoices } from "@/lib/preference-search";

function ProfileForms({
  user,
  toast,
}: {
  user: User;
  toast: (message: string) => void;
}) {
  // State cập nhật thông tin
  const [fullName, setFullName] = useState(user.fullName || "");
  const [email, setEmail] = useState(user.email || "");
  const [address, setAddress] = useState(user.address || "");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // State đổi mật khẩu
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileLoading(true);

    try {
      await api.updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        address: address.trim(),
      });
      setProfileMsg({ type: "success", text: "Cập nhật thông tin thành công!" });
      toast("Đã lưu thông tin tài khoản.");
    } catch (err) {
      setProfileMsg({
        type: "error",
        text: err instanceof ApiError ? err.message : "Cập nhật thông tin thất bại.",
      });
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);

    if (newPassword.length < 6) {
      setPwdMsg({ type: "error", text: "Mật khẩu mới phải có ít nhất 6 ký tự!" });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: "error", text: "Mật khẩu xác nhận không khớp!" });
      return;
    }

    setPwdLoading(true);

    try {
      await api.changePassword({ currentPassword, newPassword });
      setPwdMsg({ type: "success", text: "Đổi mật khẩu thành công!" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast("Đổi mật khẩu thành công.");
    } catch (err) {
      setPwdMsg({
        type: "error",
        text: err instanceof ApiError ? err.message : "Đổi mật khẩu thất bại.",
      });
    } finally {
      setPwdLoading(false);
    }
  };

  const inputClass =
    "h-11 w-full min-w-0 rounded-btn border border-line bg-bg px-3 text-sm focus:border-accent focus:outline-none";

  return (
    <div className="grid items-stretch gap-6 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 xl:gap-8">
      {/* Form Thông tin tài khoản */}
      <div className="flex min-w-0 flex-col justify-between rounded-card border border-line bg-bg p-4 sm:p-6">
        <div>
          <h1 id="profile-heading" className="mb-4 text-xl font-semibold sm:text-2xl">
            Thông tin tài khoản
          </h1>

          {profileMsg ? (
            <div
              role="alert"
              className={`mb-4 rounded-btn p-3 text-sm ${
                profileMsg.type === "success"
                  ? "bg-accent-soft text-accent"
                  : "bg-danger/10 text-danger"
              }`}
            >
              {profileMsg.text}
            </div>
          ) : null}

          <form id="profile-form" onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label htmlFor="fullName" className="mb-1 block text-sm font-medium">
                Họ và tên
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                placeholder="Nhập họ và tên..."
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="address" className="mb-1 block text-sm font-medium">
                Địa chỉ giao hàng mặc định
              </label>
              <textarea
                id="address"
                rows={3}
                autoComplete="street-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành..."
                className="w-full min-w-0 rounded-btn border border-line bg-bg px-3 py-2.5 text-sm focus:border-accent focus:outline-none"
              />
            </div>
          </form>
        </div>

        <div className="pt-4">
          <Button form="profile-form" type="submit" disabled={profileLoading} className="w-full sm:w-auto">
            {profileLoading ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </div>
      </div>

      {/* Form Đổi mật khẩu */}
      <div className="flex min-w-0 flex-col justify-between rounded-card border border-line bg-bg p-4 sm:p-6">
        <div>
          <h2 className="mb-4 text-xl font-semibold">Đổi mật khẩu</h2>

          {pwdMsg ? (
            <div
              role="alert"
              className={`mb-4 rounded-btn p-3 text-sm ${
                pwdMsg.type === "success"
                  ? "bg-accent-soft text-accent"
                  : "bg-danger/10 text-danger"
              }`}
            >
              {pwdMsg.text}
            </div>
          ) : null}

          <form id="pwd-form" onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label htmlFor="currentPassword" className="mb-1 block text-sm font-medium">
                Mật khẩu hiện tại
              </label>
              <input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="newPassword" className="mb-1 block text-sm font-medium">
                Mật khẩu mới
              </label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
              <p className="mt-1 text-xs text-muted">Tối thiểu 6 ký tự.</p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>
          </form>
        </div>

        <div className="pt-4">
          <Button form="pwd-form" type="submit" disabled={pwdLoading} className="w-full sm:w-auto">
            {pwdLoading ? "Đang xử lý..." : "Cập nhật mật khẩu"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ProfileClient() {
  const { user, ready, toast } = useStore();
  const [preferencesPromptFor, setPreferencesPromptFor] = useState<number | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void api.preferences().then(({ preferences }) => {
      const hasChoices = hasPreferenceChoices(preferences);
      if (!cancelled) setPreferencesPromptFor(hasChoices ? null : userId);
    }).catch(() => { /* Keep the profile usable if preferences cannot be loaded. */ });
    return () => { cancelled = true; };
  }, [userId]);

  return (
    <Container className="grid items-start gap-6 py-8 sm:py-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:py-16 xl:grid-cols-[260px_minmax(0,1fr)] xl:gap-10">
      <AccountSidebar />

      <section aria-labelledby="profile-heading" className="min-w-0 space-y-6 sm:space-y-8">
        {!ready ? (
          <p className="text-muted">Đang tải...</p>
        ) : !user ? (
          <EmptyState
            title="Đăng nhập để xem thông tin"
            text="Bạn cần đăng nhập để quản lý thông tin tài khoản và đổi mật khẩu."
            href="/dang-nhap?next=/thong-tin-ca-nhan"
            cta="Đăng nhập"
          />
        ) : (
          <>
          {preferencesPromptFor === user.id ? <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-bg p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">Sở thích mua sắm</h2>
              <p className="mt-1 text-sm text-muted">Chọn danh mục, ngân sách và ưu tiên để nhận gợi ý phù hợp hơn.</p>
            </div>
            <ButtonLink href="/so-thich?next=/thong-tin-ca-nhan" variant="ghost">Chọn sở thích</ButtonLink>
          </div> : null}
          <ProfileForms
            key={`${user.id}-${user.fullName ?? ""}-${user.email}-${user.address ?? ""}`}
            user={user}
            toast={toast}
          />
          </>
        )}
      </section>
    </Container>
  );
}
