"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/components/store";
import { api } from "@/lib/api";

/** Ghi nhận lượt xem sản phẩm khi người dùng đã đăng nhập mở trang chi tiết. */
export function ProductViewTracker({ productId }: { productId: number }) {
  const { user, ready } = useStore();
  const sentFor = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || !user) return;
    const key = `${user.id}:${productId}`;
    if (sentFor.current === key) return;
    sentFor.current = key;
    api.recordProductView(productId).catch(() => {});
  }, [ready, user, productId]);

  return null;
}
