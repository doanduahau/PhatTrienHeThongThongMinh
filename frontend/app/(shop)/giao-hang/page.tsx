import { Suspense } from "react";
import { connection } from "next/server";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { Metadata } from "next";
import Link from "next/link";
import { SupportDetails, SupportPage } from "@/components/support-page";

export const metadata: Metadata = {
  title: "Giao hàng",
  description: "Thời gian, phí giao hàng và hướng dẫn nhận hàng tại Gear Shop.",
};

async function ShippingOptions() {
  await connection();
  const methods = await api.shippingMethods().catch(() => []);
  const active = methods.filter((method) => method.isActive !== false);
  if (!active.length) {
    return <p>Vui lòng kiểm tra lại phương thức giao hàng khi thanh toán.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {active.map((method) => (
        <li key={method.id} className="grid gap-2 py-5 sm:grid-cols-[1.1fr_1fr_1fr] sm:items-center sm:gap-6">
          <h2 className="font-medium">{method.name}</h2>
          <p className="text-sm text-muted">{method.estimatedDays || "Theo lịch giao hàng"}</p>
          <p className="text-sm font-medium">{money(method.fee)}</p>
        </li>
      ))}
    </ul>
  );
}

export default function ShippingPage() {
  return (
    <SupportPage title="Giao hàng" intro="Chọn cách nhận hàng phù hợp với bạn.">
      <section aria-label="Thời gian và phí giao hàng">
        <div className="hidden grid-cols-[1.1fr_1fr_1fr] gap-6 border-b border-line pb-4 text-xs text-muted sm:grid"><span>Hình thức</span><span>Thời gian dự kiến</span><span>Phí giao hàng</span></div>
        <Suspense fallback={<p className="py-4 text-muted">Đang tải phương thức giao hàng…</p>}>
          <ShippingOptions />
        </Suspense>
      </section>

      <section aria-label="Thông tin nhận hàng">
        <SupportDetails title="Khi nào đơn được gửi?">
          <p>Đơn trước 15:00, thứ Hai đến thứ Bảy: xử lý trong ngày. Đơn sau giờ này, Chủ nhật hoặc ngày lễ: xử lý vào ngày làm việc tiếp theo.</p>
        </SupportDetails>
        <SupportDetails title="Kiểm tra hàng khi nhận">
          <p>Kiểm tra hộp, niêm phong và ngoại quan cùng bưu tá trước khi ký nhận hoặc thanh toán COD. Có thể từ chối nhận nếu hộp hư hỏng nặng hoặc mất niêm phong.</p>
          <p>Nên quay video mở hộp để hỗ trợ xử lý khi thiếu phụ kiện hoặc hư hỏng do vận chuyển.</p>
        </SupportDetails>
        <SupportDetails title="Theo dõi đơn ở đâu?">
          <p>Xem trạng thái trong <Link href="/don-hang" className="text-ink underline underline-offset-4">Đơn hàng</Link>. Cần hỗ trợ? <Link href="/lien-he" className="text-ink underline underline-offset-4">Liên hệ với chúng tôi</Link>.</p>
        </SupportDetails>
      </section>
      <Link href="/don-hang" className="inline-flex min-h-12 items-center gap-4 rounded-full bg-ink px-6 text-sm font-medium text-bg">Xem đơn hàng <span aria-hidden="true">→</span></Link>
    </SupportPage>
  );
}
