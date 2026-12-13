"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type {
  MlCuration,
  MlSearchIntent,
  Product,
} from "@/lib/types";
import { useStore } from "@/components/store";
import { Button } from "@/components/ui";
import {
  ErrorNote,
  Field,
  Note,
  Pill,
  Select,
  TextInput,
  Thumb,
  errorMessage,
} from "@/components/admin/ui";

type CurationTab = "bundles" | "featured" | "search";

export function MlCurationSection({
  online: onlineProp,
  onChanged,
}: {
  online?: boolean;
  onChanged?: () => void;
}) {
  const { toast } = useStore();
  const [tab, setTab] = useState<CurationTab>("bundles");
  const [detectedOnline, setDetectedOnline] = useState<boolean>(onlineProp ?? true);
  const online = onlineProp ?? detectedOnline;

  const [curation, setCuration] = useState<MlCuration | null>(null);
  const [curationError, setCurationError] = useState<string | null>(null);
  const [curationLoading, setCurationLoading] = useState(true);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  // Tab 1: Mua kèm
  const [bundleSearch, setBundleSearch] = useState("");
  const [bundleProductIds, setBundleProductIds] = useState<number[]>([]);
  const [busyBundle, setBusyBundle] = useState(false);

  // Tab 2: Nổi bật
  const [minRating, setMinRating] = useState("4.2");
  const [minSoldCount, setMinSoldCount] = useState("3");
  const [featuredSearch, setFeaturedSearch] = useState("");
  const [busyFeatured, setBusyFeatured] = useState(false);

  // Tab 3: Tìm kiếm
  const [sampleText, setSampleText] = useState("");
  const [sampleIntent, setSampleIntent] = useState<MlSearchIntent>("tim_kiem_san_pham");
  const [busySearch, setBusySearch] = useState(false);

  const loadCuration = useCallback(async () => {
    setCurationLoading(true);
    try {
      const data = await api.admin.mlCuration();
      setCuration(data);
      setCurationError(null);
      setMinRating(String(data.featured_rules.min_rating));
      setMinSoldCount(String(data.featured_rules.min_sold_count));
    } catch (err) {
      setCurationError(errorMessage(err, "Không tải được dữ liệu dạy gợi ý."));
    } finally {
      setCurationLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const res = await api.admin.products({ limit: 100, isActive: true });
      setProducts(res.items);
    } catch {
      // bỏ qua
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadCuration();
      void loadProducts();
      if (onlineProp === undefined) {
        void api.admin
          .mlStatus()
          .then((s) => setDetectedOnline(Boolean(s.online)))
          .catch(() => setDetectedOnline(false));
      }
    });
  }, [loadCuration, loadProducts, onlineProp]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products],
  );

  const productLabel = (id: number | string) => {
    const found = productMap.get(String(id));
    return found ? found.name : `#${id}`;
  };

  /* ------------------------------ Tab 1: Mua kèm ----------------------------- */
  const filteredBundleProducts = useMemo(() => {
    const kw = bundleSearch.trim().toLowerCase();
    return products
      .filter((p) => !kw || p.name.toLowerCase().includes(kw))
      .slice(0, 30);
  }, [products, bundleSearch]);

  const toggleBundleProduct = (id: number) => {
    setBundleProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddBundle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (bundleProductIds.length < 2) return;
    setBusyBundle(true);
    setCurationError(null);
    try {
      const created = await api.admin.addMlBundleSample({
        main_product_id: bundleProductIds[0],
        companion_product_ids: bundleProductIds.slice(1),
      });
      setCuration((prev) =>
        prev ? { ...prev, bundle_samples: [...prev.bundle_samples, created] } : prev,
      );
      setBundleProductIds([]);
      toast("Đã thêm nhóm mua kèm.");
      onChanged?.();
    } catch (err) {
      setCurationError(errorMessage(err, "Không thêm được nhóm mua kèm."));
    } finally {
      setBusyBundle(false);
    }
  };

  const handleDeleteBundle = async (id: string) => {
    setBusyBundle(true);
    setCurationError(null);
    try {
      await api.admin.deleteMlBundleSample(id);
      setCuration((prev) =>
        prev
          ? { ...prev, bundle_samples: prev.bundle_samples.filter((b) => b.id !== id) }
          : prev,
      );
      toast("Đã xóa.");
      onChanged?.();
    } catch (err) {
      setCurationError(errorMessage(err, "Không xóa được."));
    } finally {
      setBusyBundle(false);
    }
  };

  /* --------------------------- Tab 2: Nổi bật ------------------------- */
  const handleSaveFeaturedRules = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ratingVal = Number(minRating);
    const soldVal = Number(minSoldCount);
    if (!Number.isFinite(ratingVal) || ratingVal < 0 || ratingVal > 5) {
      setCurationError("Sao tối thiểu từ 0 đến 5.");
      return;
    }
    if (!Number.isFinite(soldVal) || soldVal < 0) {
      setCurationError("Lượt bán tối thiểu >= 0.");
      return;
    }
    setBusyFeatured(true);
    setCurationError(null);
    try {
      const updated = await api.admin.updateMlFeaturedRules({
        min_rating: ratingVal,
        min_sold_count: Math.floor(soldVal),
      });
      setCuration((prev) => (prev ? { ...prev, featured_rules: updated } : prev));
      toast("Đã lưu tiêu chí.");
      onChanged?.();
    } catch (err) {
      setCurationError(errorMessage(err, "Không lưu được."));
    } finally {
      setBusyFeatured(false);
    }
  };

  const handleFeaturedOverride = async (productId: number | string, value: boolean | null) => {
    setBusyFeatured(true);
    setCurationError(null);
    try {
      const updated = await api.admin.updateMlFeaturedRules({
        overrides: { [String(productId)]: value },
      });
      setCuration((prev) => (prev ? { ...prev, featured_rules: updated } : prev));
      toast(value === true ? "Đã ghim nổi bật." : value === false ? "Đã ẩn." : "Đã bỏ tùy chỉnh.");
      onChanged?.();
    } catch (err) {
      setCurationError(errorMessage(err, "Không cập nhật được."));
    } finally {
      setBusyFeatured(false);
    }
  };

  const filteredFeaturedProducts = useMemo(() => {
    const kw = featuredSearch.trim().toLowerCase();
    if (!kw) return products.slice(0, 30);
    return products.filter((p) => p.name.toLowerCase().includes(kw)).slice(0, 30);
  }, [products, featuredSearch]);

  const overrideEntries = Object.entries(curation?.featured_rules.overrides ?? {});

  /* ---------------------------- Tab 3: Tìm kiếm -------------------------- */
  const handleAddSearchSample = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = sampleText.trim();
    if (!trimmed) return;
    setBusySearch(true);
    setCurationError(null);
    try {
      const created = await api.admin.addMlSearchSample({
        text: trimmed,
        intent: sampleIntent,
      });
      setCuration((prev) =>
        prev ? { ...prev, search_samples: [...prev.search_samples, created] } : prev,
      );
      setSampleText("");
      toast("Đã thêm mẫu.");
      onChanged?.();
    } catch (err) {
      setCurationError(errorMessage(err, "Không thêm được mẫu."));
    } finally {
      setBusySearch(false);
    }
  };

  const handleDeleteSearchSample = async (id: string) => {
    setBusySearch(true);
    setCurationError(null);
    try {
      await api.admin.deleteMlSearchSample(id);
      setCuration((prev) =>
        prev
          ? { ...prev, search_samples: prev.search_samples.filter((s) => s.id !== id) }
          : prev,
      );
      toast("Đã xóa.");
      onChanged?.();
    } catch (err) {
      setCurationError(errorMessage(err, "Không xóa được."));
    } finally {
      setBusySearch(false);
    }
  };

  return (
    <section
      aria-label="Dạy gợi ý"
      className="min-w-0 space-y-4 rounded-card border border-line bg-bg p-4 sm:p-5"
    >
      <div className="flex flex-col items-stretch gap-3 border-b border-line pb-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">Dạy gợi ý</h2>
        <div role="tablist" aria-label="Nhóm dạy gợi ý" className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "bundles", label: "Mua kèm" },
              { id: "featured", label: "Nổi bật" },
              { id: "search", label: "Tìm kiếm" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap rounded-btn px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent text-accent-text"
                    : "border border-line bg-bg text-ink hover:bg-subtle"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Mua kèm */}
      {tab === "bundles" ? (
        <div className="space-y-4">
          {!online ? <Note>AI đang ở chế độ dự phòng.</Note> : null}
          <ErrorNote message={curationError} />

          <form
            onSubmit={handleAddBundle}
            className="min-w-0 space-y-3 rounded-card border border-line bg-subtle/30 p-3.5 sm:p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 text-sm font-semibold">
                Nhóm mua kèm ({bundleProductIds.length} sản phẩm)
              </span>
              <Button
                type="submit"
                size="sm"
                className="shrink-0"
                disabled={!online || busyBundle || bundleProductIds.length < 2}
              >
                {busyBundle ? "Đang thêm…" : "Thêm nhóm"}
              </Button>
            </div>

            {bundleProductIds.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {bundleProductIds.map((pid) => (
                  <span
                    key={pid}
                    className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-medium text-accent"
                  >
                    <span className="min-w-0 truncate">{productLabel(pid)}</span>
                    <button
                      type="button"
                      onClick={() => toggleBundleProduct(pid)}
                      aria-label={`Bỏ ${productLabel(pid)}`}
                      className="shrink-0 text-accent/80 hover:text-accent"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            <TextInput
              value={bundleSearch}
              onChange={(e) => setBundleSearch(e.target.value)}
              placeholder="Tìm sản phẩm…"
              aria-label="Tìm sản phẩm cho nhóm mua kèm"
            />

            {productsLoading ? (
              <Note>Đang tải…</Note>
            ) : (
              <div className="grid max-h-[380px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:max-h-[480px] sm:grid-cols-2">
                {filteredBundleProducts.map((p) => {
                  const checked = bundleProductIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex min-w-0 cursor-pointer items-center gap-2.5 rounded-btn border px-3 py-2 text-sm ${
                        checked
                          ? "border-accent/50 bg-accent-soft/40"
                          : "border-line bg-bg hover:bg-subtle/60"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBundleProduct(p.id)}
                        className="size-4 shrink-0 accent-accent"
                      />
                      <Thumb src={p.imageUrl} alt={p.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="text-xs text-muted">{money(p.price)}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </form>

          {curationLoading ? (
            <Note>Đang tải…</Note>
          ) : curation?.bundle_samples.length ? (
            <ul className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
              {curation.bundle_samples.map((sample) => {
                const groupIds = [sample.main_product_id, ...sample.companion_product_ids];
                return (
                  <li
                    key={sample.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-btn border border-line px-3.5 py-2.5 text-sm sm:px-4"
                  >
                    <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                      {groupIds.map((pid, idx) => (
                        <span
                          key={`${sample.id}-${pid}-${idx}`}
                          className="max-w-full truncate rounded-full border border-line bg-subtle px-3 py-1 text-xs font-medium text-ink"
                        >
                          {productLabel(pid)}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={busyBundle}
                      onClick={() => void handleDeleteBundle(sample.id)}
                      className="shrink-0 px-2 py-1 text-xs text-danger hover:underline disabled:opacity-50"
                    >
                      Xóa
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Note>Chưa có nhóm mua kèm.</Note>
          )}
        </div>
      ) : null}

      {/* Tab 2: Nổi bật */}
      {tab === "featured" ? (
        <div className="space-y-4">
          {!online ? <Note>AI đang ở chế độ dự phòng.</Note> : null}
          <ErrorNote message={curationError} />

          <form
            onSubmit={handleSaveFeaturedRules}
            className="grid gap-3 rounded-card border border-line bg-subtle/30 p-3.5 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-4"
          >
            <Field label="Sao tối thiểu">
              <TextInput
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={minRating}
                disabled={!online || busyFeatured}
                onChange={(e) => setMinRating(e.target.value)}
              />
            </Field>
            <Field label="Lượt bán tối thiểu">
              <TextInput
                type="number"
                min="0"
                step="1"
                value={minSoldCount}
                disabled={!online || busyFeatured}
                onChange={(e) => setMinSoldCount(e.target.value)}
              />
            </Field>
            <Button type="submit" className="w-full sm:w-auto" disabled={!online || busyFeatured}>
              {busyFeatured ? "Đang lưu…" : "Lưu"}
            </Button>
          </form>

          <div className="min-w-0 space-y-3 rounded-card border border-line bg-subtle/30 p-3.5 sm:p-4">
            {overrideEntries.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {overrideEntries.map(([pid, isFeatured]) => (
                  <span
                    key={pid}
                    className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                      isFeatured
                        ? "border-accent/30 bg-accent-soft text-accent"
                        : "border-line bg-bg text-muted"
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      {isFeatured ? "★ " : "Ẩn: "}
                      {productLabel(pid)}
                    </span>
                    <button
                      type="button"
                      disabled={!online || busyFeatured}
                      onClick={() => void handleFeaturedOverride(pid, null)}
                      aria-label={`Bỏ ${productLabel(pid)}`}
                      className="shrink-0 opacity-75 hover:opacity-100"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            <TextInput
              value={featuredSearch}
              onChange={(e) => setFeaturedSearch(e.target.value)}
              placeholder="Tìm sản phẩm để ghim hoặc ẩn…"
              aria-label="Tìm sản phẩm nổi bật"
            />

            {productsLoading ? (
              <Note>Đang tải…</Note>
            ) : (
              <div className="grid max-h-[380px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:max-h-[480px] xl:grid-cols-2">
                {filteredFeaturedProducts.map((p) => {
                  const currentOverride = curation?.featured_rules.overrides?.[String(p.id)];
                  return (
                    <div
                      key={p.id}
                      className={`flex min-w-0 flex-col gap-2.5 rounded-btn border px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between ${
                        currentOverride === true
                          ? "border-accent/50 bg-accent-soft/40"
                          : "border-line bg-bg"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Thumb src={p.imageUrl} alt={p.name} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="text-xs text-muted">{money(p.price)}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:shrink-0 sm:items-center">
                        <Button
                          type="button"
                          size="sm"
                          variant={currentOverride === true ? "primary" : "ghost"}
                          disabled={!online || busyFeatured}
                          onClick={() =>
                            void handleFeaturedOverride(
                              p.id,
                              currentOverride === true ? null : true,
                            )
                          }
                        >
                          Nổi bật
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={currentOverride === false ? "dark" : "ghost"}
                          disabled={!online || busyFeatured}
                          onClick={() =>
                            void handleFeaturedOverride(
                              p.id,
                              currentOverride === false ? null : false,
                            )
                          }
                        >
                          Ẩn
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Tab 3: Tìm kiếm */}
      {tab === "search" ? (
        <div className="space-y-4">
          {!online ? <Note>AI đang ở chế độ dự phòng.</Note> : null}
          <ErrorNote message={curationError} />

          <div className="grid gap-4">
            <div className="min-w-0 space-y-3 rounded-card border border-line bg-subtle/30 p-3.5 sm:p-4">
              <h3 className="text-sm font-semibold">Câu tìm kiếm mẫu</h3>
              <form
                onSubmit={handleAddSearchSample}
                className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_165px_auto] lg:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_165px_auto]"
              >
                <TextInput
                  value={sampleText}
                  onChange={(e) => setSampleText(e.target.value)}
                  placeholder="VD: chuột không dây dưới 1 triệu"
                  aria-label="Câu tìm kiếm mẫu"
                  className="lg:col-span-2 xl:col-span-1"
                  disabled={!online || busySearch}
                />
                <Select
                  aria-label="Loại câu tìm kiếm"
                  value={sampleIntent}
                  disabled={!online || busySearch}
                  onChange={(e) => setSampleIntent(e.target.value as MlSearchIntent)}
                >
                  <option value="tim_kiem_san_pham">Tìm sản phẩm</option>
                  <option value="ngoai_pham_vi">Ngoài phạm vi</option>
                </Select>
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={!online || busySearch || !sampleText.trim()}
                >
                  Thêm
                </Button>
              </form>

              {curation?.search_samples.length ? (
                <ul className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1 sm:max-h-[480px]">
                  {curation.search_samples.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-btn border border-line bg-bg px-3.5 py-2 text-sm"
                    >
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span className="min-w-0 break-words">“{item.text}”</span>
                        <Pill tone={item.intent === "tim_kiem_san_pham" ? "ok" : "neutral"}>
                          {item.intent === "tim_kiem_san_pham" ? "Tìm sản phẩm" : "Ngoài phạm vi"}
                        </Pill>
                      </div>
                      <button
                        type="button"
                        disabled={busySearch}
                        onClick={() => void handleDeleteSearchSample(item.id)}
                        className="shrink-0 px-2 py-1 text-xs text-danger hover:underline disabled:opacity-50"
                      >
                        Xóa
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <Note>Chưa có mẫu nào.</Note>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
