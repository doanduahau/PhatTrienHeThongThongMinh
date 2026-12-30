import type { Metadata } from "next";
import { Suspense } from "react";
import OrdersClient from "./orders-client";

export const metadata: Metadata = { title: "Đơn hàng" };

async function OrdersContent({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const { order } = await searchParams;
  const id = typeof order === "string" && /^\d{1,10}$/.test(order) ? Number(order) : 0;
  return <OrdersClient focusedOrderId={id > 0 && id <= 2147483647 ? id : null} />;
}

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  return (
    <Suspense fallback={null}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
