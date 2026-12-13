import type { Metadata } from "next";
import Link from "next/link";
import { SupportDetails, SupportPage } from "@/components/support-page";

export const metadata: Metadata = {
  title: "Giao hàng",
  description: "Thời gian, phí giao hàng và hướng dẫn nhận hàng tại Gear Shop.",
};

const METHODS = [
  { name: "Tiêu chuẩn", area: "Toàn quốc", time: "2–4 ngày làm việc", fee: "30.000 ₫" },
  { name: "Giao nhanh", area: "TP.HCM & Hà Nội", time: "24–48 giờ", fee: "25.000–35.000 ₫" },
  { name: "Hỏa tốc", area: "Nội thành TP.HCM", time: "1–2 giờ sau xác nhận", fee: "Theo ứng dụng vận chuyển" },
];

export default function ShippingPage() {
  return (
    <SupportPage title="Giao hàng" intro="Chọn cách nhận hàng phù hợp với bạn.">
      <section aria-label="Thời gian và phí giao hàng">
        <div className="hidden grid-cols-[1.1fr_1fr_1fr] gap-6 border-b border-line pb-4 text-xs text-muted sm:grid"><span>Hình thức</span><span>Thời gian dự kiến</span><span>Phí giao hàng</span></div>
        {METHODS.map((method) => (
          <div key={method.name} className="grid gap-3 border-b border-line py-6 sm:grid-cols-[1.1fr_1fr_1fr] sm:items-center sm:gap-6">
            <div><h2 className="text-base font-medium">{method.name}</h2><p className="mt-1 text-xs text-muted">{method.area}</p></div>
            <p className="text-sm text-muted">{method.time}</p>
            <p className="text-sm font-medium">{method.fee}</p>
          </div>
        ))}
        <p className="mt-4 text-sm text-muted">Miễn phí giao tiêu chuẩn cho đơn từ <span className="font-medium text-ink">1.000.000 ₫</span>.</p>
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
