import type { Metadata } from "next";
import Link from "next/link";
import { SupportDetails, SupportPage } from "@/components/support-page";

export const metadata: Metadata = {
  title: "Đổi trả",
  description: "Điều kiện đổi mới, cách gửi yêu cầu và thông tin bảo hành tại Gear Shop.",
};

export default function ReturnsPage() {
  return (
    <SupportPage title="Đổi trả" intro="Có vấn đề với sản phẩm? Chúng tôi sẽ hỗ trợ.">
      <section className="rounded-card bg-subtle p-6 sm:p-8" aria-label="Đổi sản phẩm lỗi">
        <p className="text-4xl font-medium tracking-tight sm:text-5xl">7 ngày</p>
        <h2 className="mt-4 text-base font-medium">Đổi mới khi có lỗi từ nhà sản xuất.</h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">Miễn phí đổi 1–1 và vận chuyển hai chiều trong 7 ngày đầu nếu sản phẩm có lỗi kỹ thuật từ nhà sản xuất.</p>
      </section>

      <section aria-label="Hướng dẫn đổi trả">
        <SupportDetails title="Gửi yêu cầu như thế nào?">
          <ol className="list-decimal space-y-3 pl-5">
            <li>Gọi <a href="tel:0904135321" className="text-ink underline underline-offset-4">0904.135.321</a>, cung cấp mã đơn hoặc số điện thoại đặt hàng, kèm ảnh/video lỗi.</li>
            <li>Mang sản phẩm đến cửa hàng hoặc gửi chuyển phát để kiểm tra.</li>
            <li>Kiểm tra trong 24–48 giờ làm việc. Nếu cần chuyển hãng, thời gian xử lý trung bình 3–7 ngày làm việc.</li>
            <li>Nhân viên liên hệ để bàn giao sản phẩm sau khi xử lý.</li>
          </ol>
        </SupportDetails>
        <SupportDetails title="Sau 7 ngày thì sao?">
          <p>Sản phẩm được bảo hành chính hãng từ 12–24 tháng tùy chính sách của hãng. Tem và số serial được đối chiếu theo đơn hàng.</p>
          <p>Sau thời hạn bảo hành, cửa hàng hỗ trợ sửa chữa và bảo dưỡng có tính phí.</p>
        </SupportDetails>
        <SupportDetails title="Trường hợp không được bảo hành miễn phí">
          <ul className="list-disc space-y-2 pl-5">
            <li>Hư hỏng do rơi, va đập hoặc biến dạng.</li>
            <li>Vào nước, ẩm mốc, cháy chập hoặc dùng sai nguồn điện.</li>
            <li>Tự tháo sửa, can thiệp phần cứng hoặc mất tem niêm phong.</li>
            <li>Hao mòn tự nhiên: feet chuột, đệm tai nghe, bề mặt keycap.</li>
          </ul>
          <p>Có thể hỗ trợ sửa chữa tính phí nếu sản phẩm còn khả năng phục hồi.</p>
        </SupportDetails>
      </section>
      <div className="flex flex-wrap items-center gap-5">
        <Link href="/lien-he" className="inline-flex min-h-12 items-center gap-4 rounded-full bg-ink px-6 text-sm font-medium text-bg">Yêu cầu hỗ trợ <span aria-hidden="true">→</span></Link>
        <span className="text-xs text-muted">09:00–21:00 hằng ngày</span>
      </div>
    </SupportPage>
  );
}
