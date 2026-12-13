"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api, catalogApi } from "@/lib/api";
import type { MyProductReview, ProductRatingSummary, ProductReviewList } from "@/lib/types";
import { dateTime } from "@/lib/format";
import { useStore } from "./store";
import { Button } from "./ui";
import { errorMessage } from "./admin/ui";

export function ProductReviews({ productId, initialSummary }: {
  productId: number;
  initialSummary: ProductRatingSummary | null;
}) {
  const { user, ready, toast } = useStore();
  const router = useRouter();
  const userId = user?.id;
  const [summary, setSummary] = useState(initialSummary);
  const [reviews, setReviews] = useState<ProductReviewList | null>(null);
  const [own, setOwn] = useState<(MyProductReview & { userId: number }) | null>(null);
  const [score, setScore] = useState(0);
  const [content, setContent] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ownError, setOwnError] = useState<string | null>(null);
  const mine = own?.userId === userId ? own : null;

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(async () => {
      if (cancelled) return;
      try {
        const [nextSummary, nextReviews] = await Promise.all([catalogApi.ratingSummary(productId), catalogApi.productReviews(productId)]);
        if (!cancelled) { setSummary(nextSummary); setReviews(nextReviews); setLoadError(null); }
      } catch (err) {
        if (!cancelled) setLoadError(errorMessage(err, "Chưa tải được đánh giá."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [productId]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(async () => {
      if (cancelled) return;
      setEditing(false);
      setOwn(null);
      setScore(0);
      setContent("");
      setError(null);
      setOwnError(null);
      if (!userId) return;
      try {
        const data = await api.myProductReview(productId);
        if (!cancelled) {
          setOwn({ ...data, userId });
          setScore(data.myScore ?? 0);
          setContent(data.review?.content ?? "");
        }
      } catch (err) {
        if (!cancelled) setOwnError(errorMessage(err, "Chưa tải được đánh giá của bạn."));
      }
    });
    return () => { cancelled = true; };
  }, [productId, userId]);

  const loadPage = async (page: number) => {
    setLoading(true);
    setLoadError(null);
    try {
      const [nextSummary, nextReviews] = await Promise.all([catalogApi.ratingSummary(productId), catalogApi.productReviews(productId, page)]);
      setSummary(nextSummary);
      setReviews(nextReviews);
    } catch (err) {
      setLoadError(errorMessage(err, "Chưa tải được đánh giá."));
    } finally { setLoading(false); }
  };

  const mutate = async (action: () => Promise<unknown>, message: string) => {
    if (busy || !userId) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      toast(message);
      setEditing(false);
      await loadPage(1);
      try {
        const data = await api.myProductReview(productId);
        setOwn({ ...data, userId });
        setScore(data.myScore ?? 0);
        setContent(data.review?.content ?? "");
        setOwnError(null);
      } catch {
        setOwn(null);
        setOwnError("Đã lưu thay đổi, nhưng chưa tải lại được đánh giá của bạn. Hãy tải lại trang.");
      }
      router.refresh();
    } catch (err) {
      setError(errorMessage(err, "Không lưu được đánh giá. Vui lòng thử lại."));
    } finally { setBusy(false); }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (score < 1 || score > 5) { setError("Bạn hãy chọn từ 1 đến 5 sao."); return; }
    const text = content.trim();
    void mutate(
      () => mine?.canReview && text ? api.reviewProduct(productId, { score, content: text }) : api.rateProduct(productId, score),
      "Đã lưu đánh giá của bạn.",
    );
  };

  return (
    <section id="danh-gia" aria-labelledby="reviews-heading" className="rounded-card border border-line bg-bg p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews-heading" className="text-lg font-semibold text-ink sm:text-xl">Đánh giá &amp; nhận xét</h2>
        {ready && user ? (
          mine?.canReview || mine?.myScore || mine?.review ? (
            <Button type="button" variant="ghost" size="sm" disabled={!mine || busy} onClick={() => { setEditing(!editing); setError(null); }}>
              {editing ? "Đóng" : mine?.myScore || mine?.review ? "Sửa đánh giá" : "Viết đánh giá"}
            </Button>
          ) : null
        ) : ready ? (
          <Link href={`/dang-nhap?next=${encodeURIComponent(`/san-pham/${productId}`)}`} className="text-sm font-medium text-accent hover:underline">Đăng nhập để đánh giá</Link>
        ) : null}
      </div>

      {summary ? <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 border-b border-line pb-5">
        <div className="text-center">
          <p className="text-3xl font-bold tabular-nums text-ink">{summary.ratingCount ? Number(summary.rating).toFixed(1) : "—"}<span className="text-sm font-normal text-muted"> / 5</span></p>
          <p className="mt-1 text-xs text-muted">{summary.ratingCount} lượt đánh giá</p>
        </div>
        <div className="space-y-1.5" aria-label="Phân bố điểm đánh giá">
          {summary.distribution.map(({ score: stars, count }) => <div key={stars} className="flex items-center gap-2 text-xs text-muted" aria-label={`${stars} sao: ${count} lượt`}>
            <span className="shrink-0">{stars} <span className="text-star" aria-hidden="true">★</span></span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle"><div className="h-full rounded-full bg-accent" style={{ width: `${summary.ratingCount ? count / summary.ratingCount * 100 : 0}%` }} /></div>
            <span className="min-w-4 text-right tabular-nums">{count}</span>
          </div>)}
        </div>
      </div> : null}

      {mine && !editing && (mine.myScore || mine.review) ? <p className="mt-3 text-sm text-muted">Đánh giá của bạn: {mine.myScore ? `${mine.myScore}/5 sao` : "Chưa chấm sao"}{mine.review ? " · Đã viết nhận xét" : ""}.</p> : null}
      {editing && user && mine && (mine.canReview || mine.myScore || mine.review) ? <form onSubmit={submit} className="mt-4 space-y-4 rounded-btn bg-subtle p-4">
        <fieldset disabled={busy}>
          <legend className="mb-2 text-sm font-medium">Bạn đánh giá sản phẩm thế nào?</legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((value) => <label key={value} className={`inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-btn border px-3 text-sm has-focus-visible:outline-2 has-focus-visible:outline-accent ${score === value ? "border-accent bg-accent-soft text-accent" : "border-line bg-bg text-ink"}`}>
              <input type="radio" name={`rating-${productId}`} value={value} checked={score === value} onChange={() => setScore(value)} className="sr-only" required />
              {value} <span className="text-star" aria-hidden="true">★</span><span className="sr-only"> sao</span>
            </label>)}
          </div>
        </fieldset>
        {mine.canReview ? <label className="block text-sm font-medium">
          Nhận xét của bạn <span className="font-normal text-muted">(không bắt buộc)</span>
          <textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={2000} disabled={busy} rows={3} placeholder="Chia sẻ trải nghiệm sử dụng sản phẩm…" className="mt-2 block w-full resize-y rounded-btn border border-line bg-bg px-3 py-2 text-sm font-normal text-ink" />
          <span className="mt-1 block text-right text-xs font-normal text-muted">{content.length}/2000</span>
        </label> : <p className="text-sm text-muted">Bạn có thể chấm sao ngay. Viết nhận xét chỉ khả dụng khi đơn hàng có sản phẩm này đã giao thành công.</p>}
        {mine.review && !content.trim() ? <p className="text-xs text-muted">Gửi điểm sao sẽ giữ nhận xét cũ. Dùng “Xóa nhận xét” để xóa nội dung.</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={busy}>{busy ? "Đang lưu…" : "Gửi đánh giá"}</Button>
          {mine.myScore ? <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void mutate(() => api.removeProductRating(productId), "Đã xóa điểm sao, giữ nguyên nhận xét.")}>Xóa điểm sao</Button> : null}
          {mine.review ? <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void mutate(() => api.removeProductReview(productId), "Đã xóa nhận xét, giữ nguyên điểm sao.")}>Xóa nhận xét</Button> : null}
        </div>
      </form> : null}
      {error || ownError ? <p role="alert" className="mt-3 text-sm text-danger">{error ?? ownError}</p> : null}

      <div className="mt-5" aria-busy={loading}>
        {loadError ? <div role="alert" className="space-y-2 text-sm"><p className="text-danger">{loadError}</p><button type="button" disabled={loading} onClick={() => void loadPage(reviews?.pagination.page ?? 1)} className="text-accent hover:underline">Thử lại</button></div> : null}
        {loading ? <p role="status" className="py-4 text-sm text-muted">Đang tải nhận xét…</p>
          : reviews?.items.length ? <ul className="divide-y divide-line">
            {reviews.items.map((review) => <li key={review.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-words text-sm font-semibold">{review.username}</span>
                {review.score ? <span className="text-sm text-star" aria-label={`${review.score} trên 5 sao`}>{"★".repeat(review.score)}<span className="opacity-30">{"★".repeat(5 - review.score)}</span></span> : null}
              </div>
              <p className="mt-1 text-xs text-muted">Đã mua hàng · <time dateTime={review.createdAt}>{dateTime(review.createdAt)}</time></p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{review.content}</p>
            </li>)}
          </ul> : !loadError ? <p className="py-3 text-sm text-muted">Chưa có nhận xét nào. Hãy chia sẻ trải nghiệm của bạn.</p> : null}
        {reviews && reviews.pagination.totalPages > 1 ? <nav aria-label="Trang nhận xét" className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4 text-sm">
          <Button type="button" variant="ghost" size="sm" disabled={loading || busy || reviews.pagination.page <= 1} onClick={() => void loadPage(reviews.pagination.page - 1)}>Trước</Button>
          <span className="text-xs text-muted">{reviews.pagination.page} / {reviews.pagination.totalPages}</span>
          <Button type="button" variant="ghost" size="sm" disabled={loading || busy || reviews.pagination.page >= reviews.pagination.totalPages} onClick={() => void loadPage(reviews.pagination.page + 1)}>Sau</Button>
        </nav> : null}
      </div>
    </section>
  );
}
