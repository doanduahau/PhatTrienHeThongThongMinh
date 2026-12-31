"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import type { CategoryPreference, PreferenceOptions, Product } from "@/lib/types";
import { useStore } from "@/components/store";
import Link from "next/link";
import { money } from "@/lib/format";
import { preferenceReturnPath, preferenceSearchParams } from "@/lib/preference-search";
import { ProductGrid } from "@/components/product-card";
import { ProductGridSkeleton } from "@/components/ui";

const RECOMMENDATION_LIMIT = 8;

function Choice({ name, selected, onChange, children, disabled, multiple }: {
  name: string; selected: boolean; onChange: () => void; children: React.ReactNode; disabled: boolean; multiple?: boolean;
}) {
  return (
    <label className={`relative inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border px-5 py-3 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink ${selected ? "border-ink bg-ink text-bg" : "border-line bg-bg text-ink hover:bg-subtle"} ${disabled ? "pointer-events-none opacity-50" : ""}`}>
      <input type={multiple ? "checkbox" : "radio"} name={name} checked={selected} onChange={onChange} disabled={disabled} className="sr-only" />
      {children}
    </label>
  );
}

export default function PreferencesClient() {
  const { user, ready } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = preferenceReturnPath(searchParams.get("next"));
  const [options, setOptions] = useState<PreferenceOptions | null>(null);
  const [preferences, setPreferences] = useState<CategoryPreference[]>([]);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const skipDialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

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
          const savedItems = "categories" in saved.preferences ? saved.preferences.categories : [saved.preferences];
          setPreferences(savedItems.flatMap((item) => {
            const category = available.categories.find((option) => option.slug === item.categorySlug);
            if (!category) return [];
            const attributes = Object.fromEntries(category.attributes.flatMap((attribute) => {
              const value = item.attributes?.[attribute.key];
              return value !== undefined && attribute.options.some((option) => option.value === value)
                ? [[attribute.key, value]] : [];
            }));
            return [{ ...item, attributes }];
          }));
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Không tải được sở thích.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [user, reload, searchParams]);

  const categorySteps = preferences.flatMap((item) => {
    const category = options?.categories.find(({ slug }) => slug === item.categorySlug);
    return category ? [{ category, item }] : [];
  });
  const { category, item = {} } = categorySteps[step - 1] ?? {};
  const nextCategory = categorySteps[step]?.category;
  const totalSteps = 1 + categorySteps.length;
  const lastStep = Boolean(category && !nextCategory);
  const advanceLabel = lastStep ? "Xong" : step > 0 && nextCategory ? `Tiếp theo · ${nextCategory.name}` : "Tiếp tục";

  useEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step]);

  const budgetIndex = category?.budgetOptions.findIndex((budget) => budget.min === item.budgetMin && budget.max === item.budgetMax) ?? -1;
  const customBudget = budgetIndex < 0 && (item.budgetMin !== undefined || item.budgetMax !== undefined);
  const updateChoice = (update: (choice: CategoryPreference) => CategoryPreference) => {
    setPreferences((previous) => previous.map((choice) => choice.categorySlug === category?.slug ? update(choice) : choice));
  };
  const leave = () => {
    router.replace(next);
    router.refresh();
  };
  const loadProducts = async (value: CategoryPreference[]) => {
    if (!value.length) { leave(); return; }
    setProducts([]);
    setProductsLoading(true);
    setProductsError(null);
    try {
      const groups = await Promise.all(value.flatMap((choice) => {
        const params = preferenceSearchParams(choice, options);
        return params ? [api.searchPreferences(params).then(({ items }) => items)] : [];
      }));
      const combined: Product[] = [];
      for (let index = 0; index < RECOMMENDATION_LIMIT && combined.length < RECOMMENDATION_LIMIT; index++) {
        for (const items of groups) {
          if (items[index]) combined.push(items[index]);
          if (combined.length === RECOMMENDATION_LIMIT) break;
        }
      }
      setProducts(combined);
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : "Chưa tải được sản phẩm.");
    } finally {
      setProductsLoading(false);
    }
  };
  const save = async (value: CategoryPreference[]) => {
    setBusy(true);
    setError(null);
    try {
      await api.savePreferences(value.length ? { categories: value } : {});
      setPreferences(value);
      await loadProducts(value);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không lưu được sở thích. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };
  const pill = (name: string, selected: boolean, onChange: () => void, label: string, key: string | number) => (
    <Choice key={key} name={name} selected={selected} onChange={onChange} disabled={busy}>{label}</Choice>
  );
  const advance = () => {
    if (lastStep) void save(preferences);
    else setStep(step + 1);
  };

  return (
    <div className="flex min-h-svh flex-col">

      <section aria-labelledby="preferences-title" className={`mx-auto flex w-full flex-1 flex-col justify-center px-6 py-10 sm:px-10 ${products !== null ? "max-w-6xl" : "max-w-2xl"}`}>
        {products !== null ? (
          <>
            <h1 id="preferences-title" className="mb-8 text-center text-3xl font-medium tracking-tight sm:text-4xl">Có thể bạn thích</h1>
            {productsLoading ? <div role="status" aria-label="Đang tìm sản phẩm"><ProductGridSkeleton count={RECOMMENDATION_LIMIT} /></div>
              : productsError ? <div role="alert" className="space-y-3 text-center"><p className="text-sm text-danger">{productsError}</p><button type="button" onClick={() => void loadProducts(preferences)} className="min-h-11 rounded-full border border-line px-5 text-sm">Thử lại</button></div>
              : products.length ? <ProductGrid products={products} openInNewTab />
              : <p className="text-center text-sm text-muted">Chưa có sản phẩm phù hợp. Thử đổi lựa chọn nhé.</p>}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button type="button" disabled={busy || productsLoading} onClick={() => { setProducts(null); setStep(0); }} className="min-h-12 cursor-pointer rounded-full border border-line px-6 text-sm hover:bg-subtle disabled:opacity-50">Chọn lại</button>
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
            <div className="mb-9 text-center sm:mb-10" aria-live="polite">
              {category ? (
                <p className="mb-3 text-sm text-muted">
                  {categorySteps.map(({ category: selected }, index) => (
                    <span key={selected.slug}>
                      {index > 0 ? " - " : ""}
                      <span aria-current={selected.slug === category.slug ? "true" : undefined}>{selected.name}</span>
                    </span>
                  ))}
                </p>
              ) : null}
              <h1 id="preferences-title" ref={heading} tabIndex={-1} className="text-3xl font-medium leading-tight tracking-tight focus:outline-none sm:text-4xl">
                {category ? `Sở thích về ${category.name}` : "Bạn đang tìm gì?"}
              </h1>
              {!category ? (
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted">
                  Chọn sở thích để nhận gợi ý phù hợp. Bạn có thể cập nhật lựa chọn trong Thông tin cá nhân.
                </p>
              ) : null}
            </div>

            <div className="space-y-7">
              {step === 0 ? (
                <fieldset className="flex flex-wrap justify-center gap-3">
                  <legend className="sr-only">Danh mục sản phẩm</legend>
                  {options.categories.map(({ slug, name }) => (
                    <Choice key={slug} name="category" multiple disabled={busy}
                      selected={preferences.some((choice) => choice.categorySlug === slug)}
                      onChange={() => setPreferences((previous) => previous.some((choice) => choice.categorySlug === slug)
                        ? previous.filter((choice) => choice.categorySlug !== slug)
                        : [...previous, { categorySlug: slug }])}>
                      {name}
                    </Choice>
                  ))}
                </fieldset>
              ) : category ? (
                <div key={category.slug} className="space-y-6">
                  {category.budgetOptions.length === 0 && !customBudget && category.attributes.length === 0 ? (
                    <p className="text-center text-sm text-muted">Bạn có thể tiếp tục để nhận gợi ý cho danh mục này.</p>
                  ) : null}
                  {category.budgetOptions.length > 0 || customBudget ? (
                    <fieldset>
                      <legend className="mx-auto mb-3 text-center text-sm font-medium">Ngân sách của bạn?</legend>
                      <div className="flex flex-wrap justify-center gap-2">
                        {category.budgetOptions.map((budget, index) => pill('budget', budgetIndex === index,
                          () => updateChoice((previous) => ({ ...previous, budgetMin: budget.min, budgetMax: budget.max })), budget.label, index))}
                        {customBudget ? pill('budget', true, () => {},
                          `${item.budgetMin !== undefined ? money(item.budgetMin) : '0 ₫'} – ${item.budgetMax !== undefined ? money(item.budgetMax) : '∞'}`, 'saved') : null}
                        {pill('budget', item.budgetMin === undefined && item.budgetMax === undefined,
                          () => updateChoice((previous) => ({ ...previous, budgetMin: undefined, budgetMax: undefined })), 'Tùy ý', 'any')}
                      </div>
                    </fieldset>
                  ) : null}
                  {category.attributes.map((attribute) => (
                    <fieldset key={attribute.key}>
                      <legend className="mx-auto mb-3 text-center text-sm font-medium">{attribute.label}</legend>
                      <div className="flex flex-wrap justify-center gap-2">
                        {attribute.options.map((option, index) => pill(attribute.key, option.value === item.attributes?.[attribute.key], () => {
                          updateChoice((previous) => ({ ...previous, attributes: { ...previous.attributes, [attribute.key]: option.value } }));
                        }, option.label, index))}
                        {pill(attribute.key, item.attributes?.[attribute.key] === undefined, () => {
                          updateChoice((previous) => {
                            const attributes = { ...previous.attributes };
                            delete attributes[attribute.key];
                            return { ...previous, attributes };
                          });
                        }, 'Tùy ý', 'any')}
                      </div>
                    </fieldset>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="mt-10 flex flex-col items-center gap-3">
              <button type="button" disabled={busy || (step === 0 && preferences.length === 0)} onClick={advance} className="inline-flex min-h-12 min-w-44 items-center justify-center gap-3 rounded-full bg-ink px-8 py-3 text-sm font-medium text-bg transition-opacity hover:opacity-85 disabled:opacity-50">
                {busy ? 'Đang lưu…' : advanceLabel}
                {!busy ? <span aria-hidden="true">→</span> : null}
              </button>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {step > 0 ? <button type="button" disabled={busy} onClick={() => setStep(step - 1)} className="min-h-11 rounded-full px-4 text-sm text-muted hover:bg-subtle disabled:opacity-50">Quay lại</button> : null}
                <button type="button" disabled={busy} onClick={() => skipDialog.current?.showModal()} className="min-h-11 rounded-full px-4 text-sm text-muted hover:bg-subtle disabled:opacity-50">Để sau</button>
              </div>
            </div>
          </>
        ) : <h1 id="preferences-title" className="text-center text-2xl font-medium">Chưa tải được lựa chọn</h1>}

        {error ? <div role="alert" className="mt-5 text-center"><p className="text-sm text-danger">{error}</p>{!options ? <button type="button" onClick={() => setReload((value) => value + 1)} className="mt-3 min-h-11 px-4 text-sm text-muted underline underline-offset-4">Thử lại</button> : null}</div> : null}
      </section>

      {products === null ? <footer className="flex justify-center gap-2 px-6 pb-7 pt-4" aria-label={`Bước ${step + 1} trên ${totalSteps}`}>
        {Array.from({ length: totalSteps }, (_, index) => (
          <span key={index} aria-current={step === index ? 'step' : undefined} className={`h-1.5 rounded-full transition-all ${step === index ? 'w-6 bg-ink' : 'w-1.5 bg-line'}`} />
        ))}
      </footer> : null}

      <dialog ref={skipDialog} aria-labelledby="skip-title" aria-describedby="skip-description" className="fixed inset-0 m-auto w-[calc(100%-3rem)] max-w-sm rounded-3xl border border-line bg-bg p-7 text-ink shadow-float backdrop:bg-ink/25">
        <h2 id="skip-title" className="text-xl font-medium">Để sau?</h2>
        <p id="skip-description" className="mt-3 text-sm leading-relaxed text-muted">
          Các thay đổi từ lần lưu gần nhất sẽ bị bỏ. Bạn có thể quay lại chỉnh sở thích trong Thông tin cá nhân.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => skipDialog.current?.close()} className="min-h-11 rounded-full px-5 text-sm hover:bg-subtle">Tiếp tục</button>
          <button type="button" onClick={() => {
            skipDialog.current?.close();
            leave();
          }} className="min-h-11 rounded-full bg-ink px-5 text-sm font-medium text-bg">Để sau</button>
        </div>
      </dialog>
    </div>
  );
}
