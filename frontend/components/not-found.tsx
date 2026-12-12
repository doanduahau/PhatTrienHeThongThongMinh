import { ButtonLink, Container } from "./ui";

/** Trang 404 một cột: số lỗi, tiêu đề, mô tả và hai nút chuyển hướng, căn giữa màn hình. */
export function NotFound({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="flex min-h-[calc(100vh-7rem)] w-full items-center justify-center py-12 sm:py-16">
      <Container>
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="text-display font-bold tabular-nums text-ink">404</p>
          <h1 className="mt-4 text-h1 font-bold sm:mt-6">{title}</h1>
          <p className="mt-3 max-w-2xl text-lead text-muted sm:mt-4">{lead}</p>

          <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <ButtonLink href="/" size="lg" className="w-full sm:w-auto">
              Về trang chủ
            </ButtonLink>
            <ButtonLink href="/san-pham" variant="ghost" size="lg" className="w-full sm:w-auto">
              Xem tất cả sản phẩm
            </ButtonLink>
          </div>
        </div>
      </Container>
    </div>
  );
}
