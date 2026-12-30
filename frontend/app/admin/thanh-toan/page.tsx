import type { Metadata } from "next";
import PaymentSettingsClient from "./payment-settings-client";

export const metadata: Metadata = { title: "Cấu hình thanh toán" };
export const instant = false;

export default function AdminPaymentSettingsPage() {
  return <PaymentSettingsClient />;
}
