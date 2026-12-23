import type { Metadata } from "next";
import OrdersClient from "./orders-client";

export const metadata: Metadata = { title: "Đơn hàng" };

export default async function OrdersPage({ searchParams }: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const { order } = await searchParams;
  const id = typeof order === "string" && /^\d{1,10}$/.test(order) ? Number(order) : 0;
  return <OrdersClient focusedOrderId={id > 0 && id <= 2147483647 ? id : null} />;
}
