"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, catalogApi } from "@/lib/api";
import { money } from "@/lib/format";
import type {
  Category,
  MlBundleSample,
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
type Preview = { items: Product[]; source?: string };

function PreviewList({ preview, empty, action }: {
  preview: Preview;
  empty: string;
  action?: (product: Product) => React.ReactNode;
}) {
  return (
    <>
      <Pill tone={preview.source === "ml" ? "ok" : "neutral"}>
        {preview.source === "ml" ? "Từ mô hình hiện tại" : "Nguồn dự phòng"}
      </Pill>
      {preview.items.length ? (
        <ol className="grid max-h-[480px] content-start gap-2 overflow-y-auto lg:min-h-0 lg:max-h-none lg:flex-1">
          {preview.items.map((product, index) => (
            <li key={product.id} className="flex min-w-0 items-center gap-2 rounded-btn border border-line bg-bg p-2 text-sm">
              <span className="text-muted">{index + 1}</span>
              <Thumb src={product.imageUrl} alt="" />
              <div className="min-w-0 flex-1">
                <a className="block truncate font-medium hover:underline" href={`/san-pham/${product.id}`}>{product.name}</a>
                <p className="text-xs text-muted">{money(product.price)} · {product.rating ?? 0} sao</p>
              </div>
              {action?.(product)}
            </li>
          ))}
        </ol>
      ) : <Note>{empty}</Note>}
    </>
  );
}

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
  const [matches, setMatches] = useState<Product[]>([]);
  const [productSearchError, setProductSearchError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<number>();
  const [bundleGroups, setBundleGroups] = useState<Awaited<ReturnType<typeof api.admin.mlBundleGroups>> | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewVersion, refreshPreview] = useState(0);

  // Tab 1: Mua kèm
  const [bundleSearch, setBundleSearch] = useState("");
  const [bundleProductIds, setBundleProductIds] = useState<number[]>([]);
  const [busyBundle, setBusyBundle] = useState(false);
  const [editingBundle, setEditingBundle] = useState<string | null>(null);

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
      const ids = new Set([
        ...Object.keys(data.featured_rules.overrides),
        ...data.bundle_samples.flatMap((sample) => [sample.main_product_id, ...sample.companion_product_ids].map(String)),
      ]);
      void Promise.allSettled([...ids].map((id) => catalogApi.product(Number(id)))).then((results) => {
        setProducts((previous) => {
          const merged = new Map(previous.map((p) => [p.id, p]));
          results.forEach((result) => {
            if (result.status === "fulfilled") merged.set(result.value.id, result.value);
          });
          return [...merged.values()];
        });
      });
    } catch (err) {
      setCurationError(errorMessage(err, "Không tải được dữ liệu dạy gợi ý."));
    } finally {
      setCurationLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadCuration();
      void api.admin.categories().then((items) => {
        setCategories(items);
        setCategoryId((current) => current ?? items[0]?.id);
      }).catch(() => {
        setCategoriesError("Không tải được danh mục.");
      });
      if (onlineProp === undefined) {
        void api.admin
          .mlStatus()
          .then((s) => setDetectedOnline(Boolean(s.online)))
          .catch(() => setDetectedOnline(false));
      }
    });
  }, [loadCuration, onlineProp]);

  const productQuery = tab === "bundles" ? bundleSearch : featuredSearch;
  useEffect(() => {
    if (tab === "search") return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setProductsLoading(true);
      setProductSearchError(null);
      try {
        const { items } = await api.admin.products({ limit: 30, isActive: true, search: productQuery.trim() || undefined });
        if (!active) return;
        setMatches(items);
        setProducts((previous) => {
          const merged = new Map(previous.map((p) => [p.id, p]));
          items.forEach((p) => merged.set(p.id, p));
          return [...merged.values()];
        });
      } catch (err) {
        if (active) {
          setMatches([]);
          setProductSearchError(errorMessage(err, "Không tải được sản phẩm."));
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    }, 240);
    return () => { active = false; window.clearTimeout(timer); };
  }, [productQuery, tab]);

  useEffect(() => {
    if (tab === "bundles") {
      let active = true;
      void api.admin.mlBundleGroups()
        .then((groups) => { if (active) setBundleGroups(groups); })
        .catch((err) => { if (active) setPreviewError(errorMessage(err, "Không tải được nhóm mua kèm.")); });
      return () => { active = false; };
    }
    if (tab !== "featured" || !categoryId) return;
    let active = true;
    void catalogApi.featured(50, categoryId, true)
      .then((result) => { if (active) setPreview(result); })
      .catch((err) => { if (active) setPreviewError(errorMessage(err, "Không tải được gợi ý.")); });
    return () => { active = false; };
  }, [tab, categoryId, previewVersion]);

  const resetPreview = () => {
    setPreview(null);
    setBundleGroups(null);
    setPreviewError(null);
    refreshPreview((version) => version + 1);
  };

  const productMap = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products],
  );

  const productLabel = (id: number | string) => {
    const found = productMap.get(String(id)) ?? bundleGroups?.flat().find((product) => String(product.id) === String(id));
    return found ? found.name : `#${id}`;
  };

  /* ------------------------------ Tab 1: Mua kèm ----------------------------- */
  const editBundle = (sample: MlBundleSample) => {
    setEditingBundle(sample.id);
    setBundleProductIds([sample.main_product_id, ...sample.companion_product_ids].map(Number));
    setBundleSearch("");
  };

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
      const body = {
        main_product_id: bundleProductIds[0],
        companion_product_ids: bundleProductIds.slice(1),
      };
      const saved = editingBundle ? await api.admin.updateMlBundleSample(editingBundle, body) : await api.admin.addMlBundleSample(body);
      setCuration((prev) =>
        prev ? {
          ...prev,
          bundle_samples: editingBundle ? prev.bundle_samples.map((sample) => sample.id === saved.id ? saved : sample) : [...prev.bundle_samples, saved],
        } : prev,
      );
      setBundleProductIds([]);
      setEditingBundle(null);
      toast(editingBundle ? "Đã lưu nhóm mua kèm." : "Đã thêm nhóm mua kèm.");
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
                onClick={() => {
                  if (item.id !== tab) {
                    setTab(item.id);
                    resetPreview();
                  }
                }}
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

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-subtle/30 p-4 lg:min-h-0 lg:[contain:size]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Các nhóm mua kèm đang dùng</h3>
                <Button size="sm" variant="ghost" onClick={resetPreview}>Tải lại</Button>
              </div>
              <ErrorNote message={previewError} />
              {bundleGroups ? (bundleGroups.length ? (
                <ul className="max-h-[480px] space-y-2 overflow-y-auto pr-1 lg:min-h-0 lg:max-h-none lg:flex-1">
                  {bundleGroups.map((group, index) => (
                    <li key={group.map((product) => product.id).join("-")}>
                      <details className="group rounded-btn border border-line bg-bg">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                          Mẫu {index + 1}
                          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none"
                            className="size-4 shrink-0 origin-center text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none">
                            <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </summary>
                        <ul className="space-y-2 border-t border-line p-3">
                          {group.map((product) => (
                            <li key={product.id} className="flex min-w-0 items-center gap-2">
                              <Thumb src={product.imageUrl} alt="" />
                              <a href={`/san-pham/${product.id}`} className="min-w-0 text-sm font-medium hover:underline">{product.name}</a>
                            </li>
                          ))}
                        </ul>
                      </details>
                    </li>
                  ))}
                </ul>
              ) : <Note>Mô hình hiện chưa có nhóm mua kèm.</Note>) : !previewError ? <Note>Đang tải…</Note> : null}
            </div>
            <div className="min-w-0 space-y-4 rounded-card border border-line bg-subtle/30 p-4">
              <form
                id="bundle-teaching-form"
                onSubmit={handleAddBundle}
                className="min-w-0 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 text-sm font-semibold">
                    {editingBundle ? "Chỉnh nhóm đã dạy" : "Dạy nhóm mua kèm"} ({bundleProductIds.length} sản phẩm)
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    className="shrink-0"
                    disabled={!online || busyBundle || bundleProductIds.length < 2}
                  >
                    {busyBundle ? "Đang lưu…" : editingBundle ? "Lưu nhóm" : "Thêm nhóm"}
                  </Button>
                </div>

                {bundleProductIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {bundleProductIds.map((pid, index) => (
                      <span
                        key={pid}
                        className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-medium text-accent"
                      >
                        <span className="min-w-0 truncate">{index === 0 ? "Chính · " : "Mua kèm · "}{productLabel(pid)}</span>
                        {index > 0 ? (
                          <button type="button" className="shrink-0 underline" onClick={() => setBundleProductIds((ids) => [pid, ...ids.filter((id) => id !== pid)])}>
                            Đặt làm chính
                          </button>
                        ) : null}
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
                {editingBundle ? (
                  <Button type="button" size="sm" variant="ghost" disabled={busyBundle} onClick={() => { setEditingBundle(null); setBundleProductIds([]); }}>
                    Hủy chỉnh sửa
                  </Button>
                ) : null}

                <TextInput
                  value={bundleSearch}
                  onChange={(e) => setBundleSearch(e.target.value)}
                  placeholder="Tìm sản phẩm…"
                  aria-label="Tìm sản phẩm cho nhóm mua kèm"
                />
                <ErrorNote message={productSearchError} />

                {productsLoading ? (
                  <Note>Đang tải…</Note>
                ) : (
                  <div className="grid max-h-[380px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:max-h-[480px]">
                    {matches.map((p) => {
                      const checked = bundleProductIds.includes(p.id);
                      return (
                        <div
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
                            aria-label={`Chọn ${p.name}`}
                            onChange={() => toggleBundleProduct(p.id)}
                            className="size-4 shrink-0 accent-accent"
                          />
                          <Thumb src={p.imageUrl} alt={p.name} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{p.name}</p>
                            <p className="text-xs text-muted">{money(p.price)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </form>

              <h3 className="text-sm font-semibold">Nhóm đã dạy</h3>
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
                              {idx === 0 ? "Chính · " : "Mua kèm · "}{productLabel(pid)}
                            </span>
                          ))}
                        </div>
                        <Button type="button" size="sm" variant="ghost" disabled={!online || busyBundle} onClick={() => {
                          editBundle(sample);
                          document.getElementById("bundle-teaching-form")?.scrollIntoView({ block: "start" });
                        }}>
                          Sửa nhóm
                        </Button>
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
          </div>
        </div>
      ) : null}

      {/* Tab 2: Nổi bật */}
      {tab === "featured" ? (
        <div className="space-y-4">
          {!online ? <Note>AI đang ở chế độ dự phòng.</Note> : null}
          <ErrorNote message={curationError} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-subtle/30 p-4 lg:min-h-0 lg:[contain:size]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Sản phẩm nổi bật đang dùng</h3>
                <Button size="sm" variant="ghost" disabled={!categoryId} onClick={resetPreview}>Tải lại</Button>
              </div>
              <Field label="Danh mục">
                <Select value={categoryId ?? ""} onChange={(event) => {
                  setCategoryId(Number(event.target.value) || undefined);
                  resetPreview();
                }}>
                  <option value="">Chọn danh mục</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </Select>
              </Field>
              <ErrorNote message={previewError} />
              <ErrorNote message={categoriesError} />
              {categoryId && (preview ? <PreviewList preview={preview} empty="Danh mục này chưa có kết quả nổi bật." action={(product) => {
                const override = curation?.featured_rules.overrides[String(product.id)];
                return (
                  <Button type="button" size="sm" variant="ghost" disabled={!online || busyFeatured || !curation}
                    onClick={() => void handleFeaturedOverride(product.id, override === false ? null : false)}>
                    {override === false ? "Bỏ ẩn" : "Ẩn"}
                  </Button>
                );
              }} />
                : !previewError ? <Note>Đang tải…</Note> : null)}
            </div>
            <div className="min-w-0 space-y-4 rounded-card border border-line bg-subtle/30 p-4">
              <div>
                <h3 className="text-sm font-semibold">Quy tắc dạy nổi bật</h3>
              </div>
              <form
                onSubmit={handleSaveFeaturedRules}
                className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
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

              <div className="min-w-0 space-y-3 border-t border-line pt-4">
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
                <ErrorNote message={productSearchError} />

                {productsLoading ? (
                  <Note>Đang tải…</Note>
                ) : (
                  <div className="grid max-h-[380px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:max-h-[480px]">
                    {matches.map((p) => {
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
                              <p className="text-xs text-muted">{money(p.price)} · {p.rating ?? 0} sao</p>
                              <Pill tone={currentOverride === true ? "ok" : "neutral"}>
                                {currentOverride === true ? "Đã ghim" : currentOverride === false ? "Đã ẩn" : "Theo quy tắc"}
                              </Pill>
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
                              {currentOverride === true ? "Bỏ ghim" : "Ghim"}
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
                              {currentOverride === false ? "Bỏ ẩn" : "Ẩn"}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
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
