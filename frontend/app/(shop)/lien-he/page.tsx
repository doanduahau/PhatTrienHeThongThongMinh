import type { Metadata } from "next";
import { SupportPage } from "@/components/support-page";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Số điện thoại, email hỗ trợ và địa chỉ cửa hàng Gear Shop.",
};

const STORES = [
  { name: "Man Thiện", address: "97 Man Thiện, Phường Hiệp Phú, TP. Thủ Đức, TP. Hồ Chí Minh" },
  { name: "Nguyễn Đình Chiểu", address: "11 Nguyễn Đình Chiểu, Phường Đa Kao, Quận 1, TP. Hồ Chí Minh" },
];

export default function ContactPage() {
  return (
    <SupportPage title="Liên hệ" intro="Tư vấn sản phẩm và hỗ trợ đơn hàng.">
      <section aria-label="Gọi hỗ trợ" className="border-b border-line pb-8">
        <a href="tel:0904135321" className="inline-block text-3xl font-medium tracking-tight transition-colors hover:text-accent sm:text-5xl">0904 135 321 <span aria-hidden="true" className="text-muted">↗</span></a>
        <p className="mt-3 text-sm text-muted">Tư vấn & hỗ trợ · 09:00–21:00 hằng ngày</p>
      </section>

      <section aria-label="Email liên hệ" className="grid gap-7 sm:grid-cols-2 sm:gap-10">
        <div className="min-w-0"><h2 className="mb-2 text-sm text-muted">Hỗ trợ khách hàng</h2><a href="mailto:n23dccn009@student.ptithcm.edu.vn" className="break-all text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-ink">n23dccn009@student.ptithcm.edu.vn</a><p className="mt-2 text-xs text-muted">Phản hồi trong 24 giờ</p></div>
        <div className="min-w-0"><h2 className="mb-2 text-sm text-muted">Hợp tác kinh doanh</h2><a href="mailto:n23dccn010@student.ptithcm.edu.vn" className="break-all text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-ink">n23dccn010@student.ptithcm.edu.vn</a></div>
      </section>

      <section aria-labelledby="stores-title">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 id="stores-title" className="text-xl font-medium">Ghé cửa hàng</h2><p className="text-xs text-muted">08:30–20:00 · Mỗi ngày</p></div>
        <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2 sm:gap-10">
          {STORES.map((store) => (
            <div key={store.name}><h3 className="text-base font-medium">{store.name}</h3><p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{store.address}</p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.address)}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4">Chỉ đường <span aria-hidden="true">↗</span><span className="sr-only"> (mở tab mới)</span></a></div>
          ))}
        </div>
      </section>
    </SupportPage>
  );
}
