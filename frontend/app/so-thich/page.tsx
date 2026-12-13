import type { Metadata } from "next";
import { Suspense } from "react";
import PreferencesClient from "./preferences-client";

export const metadata: Metadata = {
  title: "Sở thích mua sắm | Gear Shop",
  description: "Chọn danh mục, ngân sách và ưu tiên mua sắm của bạn.",
};

export default function PreferencesPage() {
  return (
    <main id="main" className="min-h-svh bg-bg">
      <Suspense fallback={<div role="status" className="grid min-h-svh place-items-center text-sm text-muted">Đang tải…</div>}>
        <PreferencesClient />
      </Suspense>
    </main>
  );
}
