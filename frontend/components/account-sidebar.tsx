"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/components/store";

export function AccountSidebar() {
  const { user, logout } = useStore();
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: "/thong-tin-ca-nhan", label: "Thông tin cá nhân" },
    { href: "/don-hang", label: "Đơn hàng của tôi" },
    { href: "/gio-hang", label: "Giỏ hàng" },
  ];

  const handleLogout = async () => {
    if (!await logout()) return;
    router.push("/dang-nhap");
    router.refresh();
  };

  return (
    <aside
      aria-label="Tài khoản"
      className="h-fit min-w-0 w-full rounded-card border border-line p-3 sm:p-4 lg:sticky lg:top-24"
    >
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-line pb-3 lg:pb-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent sm:size-11 sm:text-base"
          >
            {user ? user.username.slice(0, 2).toUpperCase() : "GS"}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium">{user?.username ?? "Khách"}</p>
            <p className="truncate text-xs text-muted">
              {user?.email ?? "Chưa đăng nhập"}
            </p>
          </div>
        </div>
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-btn px-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger/10 lg:hidden"
          >
            Đăng xuất
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Điều hướng tài khoản"
        className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hover lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0"
      >
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-btn px-3 py-2 text-sm transition-colors lg:flex ${
                isActive
                  ? "bg-accent-soft font-medium text-accent"
                  : "bg-subtle hover:bg-subtle/80 lg:bg-transparent lg:hover:bg-subtle"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      {user ? (
        <div className="hidden pt-2 lg:block">
          <button
            type="button"
            onClick={handleLogout}
            className="block min-h-11 w-full cursor-pointer rounded-btn px-3 py-2 text-left text-sm text-danger transition-colors hover:bg-danger/10"
          >
            Đăng xuất
          </button>
        </div>
      ) : null}
    </aside>
  );
}
