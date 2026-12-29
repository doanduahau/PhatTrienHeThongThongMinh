"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/components/store";

const NAV = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/don-hang", label: "Đơn hàng" },
  { href: "/admin/thanh-toan", label: "Cấu hình thanh toán" },
  { href: "/admin/san-pham", label: "Sản phẩm" },
  { href: "/admin/khach-hang", label: "Khách hàng" },
  { href: "/admin/nhan-xet", label: "Nhận xét" },
  { href: "/admin/danh-muc", label: "Danh mục" },
  { href: "/admin/thuong-hieu", label: "Thương hiệu" },
  { href: "/admin/van-chuyen", label: "Vận chuyển" },
  { href: "/admin/ml", label: "Tự động học" },
  { href: "/admin/ml/day-goi-y", label: "Dạy gợi ý" },
];

const isCurrent = (pathname: string, href: string) =>
  href === "/admin" || href === "/admin/ml"
    ? pathname === href
    : pathname.startsWith(href);

/**
 * Khung riêng cho khu quản trị: header một dòng + cột điều hướng (ngăn kéo trên mobile/tablet),
 * không dùng header/footer của trang bán hàng. Quyền thật do backend chặn; lớp chặn UX
 * nằm ở AdminGate (server) và trả 404.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useStore();
  const contentRef = useRef<HTMLElement>(null);
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;
  const closeDrawer = useCallback(() => setDrawerPath(null), []);
  const active = NAV.find((item) => isCurrent(pathname, item.href)) ?? NAV[0];

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  return (
    <div className="min-w-0 overflow-x-clip lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden">
      <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-bg lg:static">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-2 px-3 sm:gap-4 sm:px-4 lg:px-6">
          <button
            type="button"
            onClick={() => setDrawerPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={drawerOpen}
            aria-controls="admin-nav-drawer"
            aria-label={drawerOpen ? "Đóng menu quản trị" : "Mở menu quản trị"}
            className="-ml-1 inline-flex size-10 shrink-0 items-center justify-center rounded-btn text-ink hover:bg-subtle lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
              aria-hidden="true"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link
            href="/admin"
            className="flex shrink-0 items-center gap-1.5 text-sm font-bold sm:gap-2 sm:text-base"
          >
            <span className="whitespace-nowrap">Gear Shop</span>
            <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-bg">
              Quản trị
            </span>
          </Link>

          <h1 className="hidden min-w-0 truncate text-sm text-muted sm:block">{active.label}</h1>

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="hidden whitespace-nowrap text-sm text-muted hover:text-accent sm:inline-block"
            >
              Về cửa hàng
            </Link>
            <span
              aria-hidden="true"
              className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent sm:flex"
            >
              {user ? user.username.slice(0, 2).toUpperCase() : "GS"}
            </span>
            <span className="hidden max-w-32 truncate text-sm font-medium md:inline">
              {user?.username}
            </span>
            <button
              type="button"
              onClick={async () => {
                if (!await logout()) return;
                router.push("/dang-nhap");
                router.refresh();
              }}
              className="cursor-pointer whitespace-nowrap rounded-btn border border-line px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-subtle sm:px-3 sm:text-sm"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      {drawerOpen ? (
        <button
          type="button"
          aria-label="Đóng menu quản trị"
          onClick={closeDrawer}
          className="fixed inset-0 z-40 cursor-default bg-ink/40 lg:hidden"
        />
      ) : null}

      <div className="mx-auto grid w-full max-w-[1600px] min-w-0 grid-cols-1 gap-6 px-3 py-5 sm:px-4 sm:py-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[220px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:px-6 lg:py-0">
        <aside
          id="admin-nav-drawer"
          aria-label="Chuyên mục quản trị"
          className={`${
            drawerOpen ? "fixed inset-y-0 left-0 z-50 flex w-64 max-w-[82vw] flex-col border-r border-line bg-bg shadow-float" : "hidden"
          } lg:static lg:z-auto lg:block lg:h-fit lg:max-h-full lg:w-auto lg:max-w-none lg:overflow-y-auto lg:border-r-0 lg:bg-transparent lg:py-8 lg:shadow-none`}
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 lg:hidden">
            <span className="text-sm font-semibold text-ink">Menu quản trị</span>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Đóng menu"
              className="inline-flex size-9 items-center justify-center rounded-btn text-muted hover:bg-subtle hover:text-ink"
            >
              ✕
            </button>
          </div>

          <nav aria-label="Điều hướng quản trị" className="flex-1 space-y-1 overflow-y-auto p-3 lg:p-0">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeDrawer}
                aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                className={`block rounded-btn px-3 py-2.5 text-sm lg:py-2 ${
                  isCurrent(pathname, item.href)
                    ? "bg-accent-soft font-medium text-accent"
                    : "hover:bg-subtle"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="shrink-0 space-y-2 border-t border-line p-3 lg:hidden">
            {user ? (
              <div className="flex items-center gap-2.5 px-2 py-1">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
                >
                  {user.username.slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0 truncate text-sm font-medium text-ink">
                  {user.username}
                </span>
              </div>
            ) : null}
            <Link
              href="/"
              onClick={closeDrawer}
              className="block rounded-btn border border-line px-3 py-2 text-center text-sm font-medium text-ink hover:bg-subtle"
            >
              Về cửa hàng
            </Link>
          </div>
        </aside>

        <main
          id="main"
          ref={contentRef}
          tabIndex={0}
          className="min-w-0 lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
