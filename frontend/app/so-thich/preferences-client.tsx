"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import type { PreferenceOptions, Product, ShoppingPreferences } from "@/lib/types";
import { useStore } from "@/components/store";
import Link from "next/link";
import { money } from "@/lib/format";
import { preferenceSearchParams } from "@/lib/preference-search";
import { ProductGrid } from "@/components/product-card";
import { ProductGridSkeleton } from "@/components/ui";

const TITLES = ["Bạn đang tìm gì?", "Ngân sách của bạn?", "Bạn thích như thế nào?"];

const SHORT_LABELS: Record<string, string> = {
  connectivity: "Kết nối", handOrientation: "Dáng chuột", layout: "Kích thước",
  supportMacos: "Hỗ trợ macOS", headphoneType: "Kiểu tai nghe", hasMic: "Micro",
  hasAnc: "Chống ồn", size: "Kích thước",
};

function Choice({ name, selected, onChange, children, disabled }: {
  name: string; selected: boolean; onChange: () => void; children: React.ReactNode; disabled: boolean;
}) {
  return (
    <label className={`relative inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border px-5 py-3 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink ${selected ? "border-ink bg-ink text-bg" : "border-line bg-bg text-ink hover:bg-subtle"} ${disabled ? "pointer-events-none opacity-50" : ""}`}>
      <input type="radio" name={name} checked={selected} onChange={onChange} disabled={disabled} className="sr-only" />
      {children}
    </label>
  );
}

export default function PreferencesClient() {
  const { user, ready, toast } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("next");
  const next = requested && /^\/[a-z0-9\-/]*(\?.*)?$/i.test(requested) && !requested.startsWith("/so-thich")
    ? requested : "/";
  const [options, setOptions] = useState<PreferenceOptions | null>(null);
  const [preferences, setPreferences] = useState<ShoppingPreferences>({});
  const [completed, setCompleted] = useState<boolean | null>(null);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const skipDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    queueMicrotask(async () => {
      setLoading(true);
      setError(null);
      try {
        const [available, saved] = await Promise.all([api.preferenceOptions(), api.preferences()]);
        if (!cancelled) {
          setOptions(available);
          setCompleted(saved.completed);
          const savedCategory = available.categories.find((category) => category.slug === saved.preferences.categorySlug);
          const attributes = Object.fromEntries((savedCategory?.attributes ?? []).flatMap((attribute) => {
            const value = saved.preferences.attributes?.[attribute.key];
            return attribute.options.some((option) => option.value === value) ? [[attribute.key, value as string | boolean]] : [];
          }));
          setPreferences(savedCategory ? { ...saved.preferences, attributes } : {});
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Không tải được sở thích.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [user, reload]);

  const category = options?.categories.find((item) => item.slug === preferences.categorySlug);
  const budgetIndex = category?.budgetOptions.findIndex((item) => item.min === preferences.budgetMin && item.max === preferences.budgetMax) ?? -1;
  const customBudget = budgetIndex < 0 && (preferences.budgetMin !== undefined || preferences.budgetMax !== undefined);
  const leave = () => {
    router.replace(next);
    router.refresh();
  };
  const loadProducts = async (value: ShoppingPreferences) => {
    const params = preferenceSearchParams(value, options);
    if (!params) { leave(); return; }
    setProducts([]);
    setProductsLoading(true);
    setProductsError(null);
    try {
      const result = await api.searchPreferences(params);
      setProducts(result.items);
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : "Chưa tải được sản phẩm.");
    } finally {
      setProductsLoading(false);
    }
  };
  const save = async (value: ShoppingPreferences) => {
    setBusy(true);
    setError(null);
    try {
      await api.savePreferences(value);
      setCompleted(true);
      setPreferences(value);
      await loadProducts(value);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không lưu được sở thích. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };
  const skipForm = async () => {
    // Khi sửa sở thích hoặc chưa tải được dữ liệu, giữ nguyên lựa chọn đã lưu.
    if (completed !== false) { leave(); return; }
    setBusy(true);
    try {
      await api.savePreferences({});
    } catch {
      toast("Chưa lưu được trạng thái bỏ qua. Bạn vẫn có thể tiếp tục và cập nhật sở thích sau.");
    } finally {
      setBusy(false);
      leave();
    }
  };
  const skipStep = () => {
    if (step === 0) { void save({}); return; }
    if (step === 1) {
      setPreferences(({ budgetMin: _min, budgetMax: _max, ...rest }) => {
        void _min; void _max;
        return rest;
      });
      if (!category?.attributes.length) {
        const { budgetMin: _min, budgetMax: _max, ...rest } = preferences;
        void _min; void _max;
        void save(rest);
      } else setStep(2);
      return;
    }
    void save({ categorySlug: preferences.categorySlug, budgetMin: preferences.budgetMin, budgetMax: preferences.budgetMax });
  };

  const pill = (name: string, selected: boolean, onChange: () => void, label: string, key: string | number) => (
    <Choice key={key} name={name} selected={selected} onChange={onChange} disabled={busy}>{label}</Choice>
  );
  const advance = () => {
    if (!category || step === 2 || (step === 1 && !category.attributes.length)) void save(category ? preferences : {});
    else setStep(step + 1);
  };
  const lastStep = step === 2 || (step === 1 && !category?.attributes.length);

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-end px-6 py-5 sm:px-10 sm:py-7">
        {products === null ? <button type="button" disabled={busy} onClick={() => skipDialog.current?.showModal()} className="min-h-11 rounded-full px-4 text-sm text-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50">Để sau</button>
          : <button type="button" onClick={leave} className="min-h-11 rounded-full px-4 text-sm text-muted hover:bg-subtle">Tiếp tục mua sắm</button>}
      </header>

      <section aria-labelledby="preferences-title" className={`mx-auto flex w-full flex-1 flex-col justify-center px-6 py-10 sm:px-10 ${products !== null ? "max-w-6xl" : "max-w-2xl"}`}>
        {products !== null ? (
          <>
            <h1 id="preferences-title" className="mb-8 text-center text-3xl font-medium tracking-tight sm:text-4xl">Có thể bạn thích</h1>
            {productsLoading ? <div role="status" aria-label="Đang tìm sản phẩm"><ProductGridSkeleton count={8} /></div>
              : productsError ? <div role="alert" className="space-y-3 text-center"><p className="text-sm text-danger">{productsError}</p><button type="button" onClick={() => void loadProducts(preferences)} className="min-h-11 rounded-full border border-line px-5 text-sm">Thử lại</button></div>
              : products.length ? <ProductGrid products={products} />
              : <p className="text-center text-sm text-muted">Chưa có sản phẩm phù hợp. Thử đổi lựa chọn nhé.</p>}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button type="button" disabled={busy || productsLoading} onClick={() => { setProducts(null); setStep(0); }} className="min-h-12 rounded-full border border-line px-6 text-sm hover:bg-subtle disabled:opacity-50">Chọn lại</button>
              <button type="button" onClick={leave} className="min-h-12 rounded-full bg-ink px-6 text-sm font-medium text-bg">Tiếp tục</button>
            </div>
          </>
        ) : !ready || (user && loading) ? <p role="status" className="text-center text-sm text-muted">Đang tải…</p> : !user ? (
          <div className="space-y-8 text-center">
            <h1 id="preferences-title" className="text-3xl font-medium tracking-tight">Chọn gu của bạn</h1>
            <Link href={`/dang-nhap?next=${encodeURIComponent('/so-thich')}`} className="inline-flex min-h-12 items-center rounded-full bg-ink px-8 text-sm font-medium text-bg">Đăng nhập</Link>
          </div>
        ) : options ? (
          <>
            <div className="mb-9 text-center sm:mb-10">
              {step > 0 && category ? <p className="mb-3 text-sm text-muted">{category.name}</p> : null}
              <h1 id="preferences-title" className="text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{TITLES[step]}</h1>
            </div>

            <div className="space-y-7">
              {step === 0 ? (
                <fieldset className="flex flex-wrap justify-center gap-3">
                  <legend className="sr-only">Danh mục</legend>
                  {options.categories.map((item) => pill('category', category?.slug === item.slug,
                    () => setPreferences({ categorySlug: item.slug }), item.name, item.slug))}
                </fieldset>
              ) : step === 1 ? (
                <fieldset className="flex flex-wrap justify-center gap-3">
                  <legend className="sr-only">Ngân sách</legend>
                  {category?.budgetOptions.map((budget, index) => pill('budget', budgetIndex === index,
                    () => setPreferences((previous) => ({ ...previous, budgetMin: budget.min, budgetMax: budget.max })), budget.label, index))}
                  {customBudget ? pill('budget', true, () => {},
                    `${preferences.budgetMin !== undefined ? money(preferences.budgetMin) : '0 ₫'} – ${preferences.budgetMax !== undefined ? money(preferences.budgetMax) : '∞'}`, 'saved') : null}
                </fieldset>
              ) : category?.attributes.map((attribute) => (
                <fieldset key={attribute.key}>
                  <legend className="mb-3 w-full text-center text-sm text-muted">{SHORT_LABELS[attribute.key] ?? attribute.label}</legend>
                  <div className="flex flex-wrap justify-center gap-2">
                    {attribute.options.map((option, index) => pill(attribute.key, option.value === preferences.attributes?.[attribute.key], () => {
                      setPreferences((previous) => ({ ...previous, attributes: { ...previous.attributes, [attribute.key]: option.value } }));
                    }, option.label, index))}
                    {pill(attribute.key, preferences.attributes?.[attribute.key] === undefined, () => {
                      setPreferences((previous) => {
                        const attributes = { ...previous.attributes };
                        delete attributes[attribute.key];
                        return { ...previous, attributes };
                      });
                    }, 'Tùy ý', 'any')}
                  </div>
                </fieldset>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-center gap-3">
              <button type="button" disabled={busy} onClick={advance} className="inline-flex min-h-12 min-w-44 items-center justify-center gap-3 rounded-full bg-ink px-8 py-3 text-sm font-medium text-bg transition-opacity hover:opacity-85 disabled:opacity-50">
                {busy ? 'Đang lưu…' : lastStep ? 'Xong' : 'Tiếp tục'}
                {!busy ? <span aria-hidden="true">→</span> : null}
              </button>
              <div className="flex items-center gap-2">
                {step > 0 ? <button type="button" disabled={busy} onClick={() => setStep(step - 1)} className="min-h-11 rounded-full px-4 text-sm text-muted hover:bg-subtle disabled:opacity-50">Quay lại</button> : null}
                <button type="button" disabled={busy} onClick={skipStep} className="min-h-11 rounded-full px-4 text-sm text-muted hover:bg-subtle disabled:opacity-50">Bỏ qua</button>
              </div>
            </div>
          </>
        ) : <h1 id="preferences-title" className="text-center text-2xl font-medium">Chưa tải được lựa chọn</h1>}

        {error ? <div role="alert" className="mt-5 text-center"><p className="text-sm text-danger">{error}</p>{!options ? <button type="button" onClick={() => setReload((value) => value + 1)} className="mt-3 min-h-11 px-4 text-sm text-muted underline underline-offset-4">Thử lại</button> : null}</div> : null}
      </section>

      {products === null ? <footer className="flex justify-center gap-2 px-6 pb-7 pt-4" aria-label={`Bước ${step + 1} trên ${category && !category.attributes.length ? 2 : 3}`}>
        {Array.from({ length: category && !category.attributes.length ? 2 : 3 }, (_, index) => (
          <span key={index} aria-current={step === index ? 'step' : undefined} className={`h-1.5 rounded-full transition-all ${step === index ? 'w-6 bg-ink' : 'w-1.5 bg-line'}`} />
        ))}
      </footer> : null}

      <dialog ref={skipDialog} aria-labelledby="skip-title" aria-describedby="skip-description" className="fixed inset-0 m-auto w-[calc(100%-3rem)] max-w-sm rounded-3xl border border-line bg-bg p-7 text-ink shadow-float backdrop:bg-ink/25">
        <h2 id="skip-title" className="text-xl font-medium">Để sau?</h2>
        <p id="skip-description" className="mt-3 text-sm leading-relaxed text-muted">
          Lựa chọn này giúp chúng tôi hiểu bạn hơn. Bạn có thể bổ sung sau trong Thông tin cá nhân.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => skipDialog.current?.close()} className="min-h-11 rounded-full px-5 text-sm hover:bg-subtle">Chọn tiếp</button>
          <button type="button" onClick={() => {
            skipDialog.current?.close();
            void skipForm();
          }} className="min-h-11 rounded-full bg-ink px-5 text-sm font-medium text-bg hover:opacity-85">Để sau</button>
        </div>
      </dialog>
    </div>
  );
}
