"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useState,
  type FormEvent,
} from "react";
import { api } from "@/lib/api";
import type {
  Category,
  CategorySpec,
  CategorySpecInput,
  CategorySpecKind,
  CategorySpecOption,
} from "@/lib/types";
import { useStore } from "@/components/store";
import { Button } from "@/components/ui";
import {
  ErrorNote,
  Field,
  Note,
  Pill,
  Select,
  Switch,
  TextInput,
  errorMessage,
} from "@/components/admin/ui";

const KEY_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;

const KIND_LABELS: Record<CategorySpecKind, string> = {
  select: "Danh sách chọn",
  text: "Văn bản",
  number: "Số",
  boolean: "Có / Không",
};

/** Chuyển nhãn tiếng Việt thành key hợp lệ (/^[a-zA-Z][a-zA-Z0-9_]*$/). */
function toSpecKey(input: string): string {
  const ascii = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!ascii) return "";
  return /^[a-zA-Z]/.test(ascii) ? ascii : `spec_${ascii}`;
}

type OptionDraft = {
  value: string;
  label: string;
  valueTouched: boolean;
};

type SpecFormState = {
  id: number | null;
  label: string;
  key: string;
  keyTouched: boolean;
  kind: CategorySpecKind;
  required: boolean;
  sortOrder: string;
  options: OptionDraft[];
};

const EMPTY_OPTION = (): OptionDraft => ({ value: "", label: "", valueTouched: false });

function createEmptyForm(nextSortOrder: number): SpecFormState {
  return {
    id: null,
    label: "",
    key: "",
    keyTouched: false,
    kind: "text",
    required: false,
    sortOrder: String(nextSortOrder),
    options: [EMPTY_OPTION()],
  };
}

function formFromSpec(spec: CategorySpec): SpecFormState {
  const options: OptionDraft[] =
    spec.kind === "select" && Array.isArray(spec.options) && spec.options.length > 0
      ? spec.options.map((opt) => ({
          value: opt.value,
          label: opt.label,
          valueTouched: true,
        }))
      : [EMPTY_OPTION()];
  return {
    id: spec.id,
    label: spec.label,
    key: spec.key,
    keyTouched: true,
    kind: spec.kind,
    required: Boolean(spec.required),
    sortOrder: String(spec.sortOrder ?? 0),
    options,
  };
}

export type CategorySpecsSectionHandle = {
  savePendingSpec: () => Promise<boolean>;
};

export const CategorySpecsSection = forwardRef<
  CategorySpecsSectionHandle,
  {
    category: Category;
    onChanged?: () => void;
  }
>(function CategorySpecsSection({ category, onChanged }, ref) {
  const { toast } = useStore();
  const [specs, setSpecs] = useState<CategorySpec[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<SpecFormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CategorySpec | null>(null);

  const loadSpecs = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.admin.categorySpecs(category.id);
      setSpecs(list);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Không tải được danh sách thông số."));
    } finally {
      setLoading(false);
    }
  }, [category.id]);

  useEffect(() => {
    queueMicrotask(() => void loadSpecs());
  }, [loadSpecs]);

  const openAdd = () => {
    setFormError(null);
    setDeleting(null);
    setForm(createEmptyForm(specs.length));
  };

  const openEdit = (spec: CategorySpec) => {
    setFormError(null);
    setDeleting(null);
    setForm(formFromSpec(spec));
  };

  const handleLabelChange = (nextLabel: string) => {
    setForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        label: nextLabel,
        key: prev.keyTouched ? prev.key : toSpecKey(nextLabel),
      };
    });
  };

  const handleOptionChange = (index: number, patch: Partial<OptionDraft>) => {
    setForm((prev) => {
      if (!prev) return prev;
      const nextOptions = prev.options.map((opt, idx) => {
        if (idx !== index) return opt;
        const updated = { ...opt, ...patch };
        if (patch.label !== undefined && !updated.valueTouched) {
          updated.value = toSpecKey(patch.label);
        }
        return updated;
      });
      return { ...prev, options: nextOptions };
    });
  };

  const addOptionRow = () => {
    setForm((prev) => (prev ? { ...prev, options: [...prev.options, EMPTY_OPTION()] } : prev));
  };

  const removeOptionRow = (index: number) => {
    setForm((prev) => {
      if (!prev) return prev;
      const nextOptions = prev.options.filter((_, idx) => idx !== index);
      return { ...prev, options: nextOptions.length > 0 ? nextOptions : [EMPTY_OPTION()] };
    });
  };

  const saveSpec = async (): Promise<boolean> => {
    if (!form) return true;

    const label = form.label.trim();
    const key = form.key.trim();
    const sortOrder = Number(form.sortOrder);

    if (!label) {
      setFormError("Tên thông số không được để trống.");
      return false;
    }
    if (!KEY_PATTERN.test(key)) {
      setFormError("Tên thông số phải có ít nhất một chữ cái hợp lệ.");
      return false;
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      setFormError("Thứ tự phải là số nguyên không âm.");
      return false;
    }

    let optionsPayload: CategorySpecOption[] | null = null;
    if (form.kind === "select") {
      const cleaned = form.options
        .map((opt) => ({ value: opt.value.trim(), label: opt.label.trim() }))
        .filter((opt) => opt.value || opt.label);

      if (cleaned.length === 0) {
        setFormError("Danh sách chọn cần ít nhất 1 lựa chọn.");
        return false;
      }
      if (cleaned.some((opt) => !opt.value || !opt.label)) {
        setFormError("Mỗi lựa chọn không được để trống.");
        return false;
      }
      const uniqueValues = new Set(cleaned.map((opt) => opt.value));
      if (uniqueValues.size !== cleaned.length) {
        setFormError("Các lựa chọn không được trùng nhau.");
        return false;
      }
      optionsPayload = cleaned;
    }

    const payload: CategorySpecInput = {
      key,
      label,
      kind: form.kind,
      required: form.required,
      sortOrder,
      options: optionsPayload,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (form.id === null) {
        await api.admin.createCategorySpec(category.id, payload);
        toast(`Đã thêm thông số "${label}".`);
      } else {
        await api.admin.updateCategorySpec(category.id, form.id, payload);
        toast(`Đã cập nhật thông số "${label}".`);
      }
      setForm(null);
      await loadSpecs();
      onChanged?.();
      return true;
    } catch (err) {
      setFormError(
        errorMessage(
          err,
          form.id === null ? "Không thêm được thông số." : "Không cập nhật được thông số.",
        ),
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  useImperativeHandle(ref, () => ({
    savePendingSpec: saveSpec,
  }));

  const submitSpec = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await saveSpec();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await api.admin.deleteCategorySpec(category.id, deleting.id);
      toast(`Đã xoá thông số "${deleting.label}".`);
      setDeleting(null);
      if (form?.id === deleting.id) setForm(null);
      await loadSpecs();
      onChanged?.();
    } catch (err) {
      toast(errorMessage(err, "Không xoá được thông số."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">Thông số kỹ thuật ({specs.length})</h3>
        </div>
        {!form ? (
          <Button type="button" size="sm" onClick={openAdd} disabled={loading || saving}>
            + Thêm thông số
          </Button>
        ) : null}
      </div>

        <ErrorNote message={error} />

        {form ? (
          <form
            onSubmit={submitSpec}
            className="space-y-4 rounded-card border border-line bg-subtle/40 p-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
              <h3 className="text-sm font-semibold text-ink">
                {form.id === null ? "Thêm thông số mới" : `Sửa thông số: ${form.label}`}
              </h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setForm(null);
                  setFormError(null);
                }}
                className="text-xs text-muted hover:text-ink"
              >
                Đóng
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tên thông số">
                <TextInput
                  value={form.label}
                  required
                  disabled={saving}
                  placeholder="Ví dụ: Trọng lượng, Chất liệu..."
                  onChange={(e) => handleLabelChange(e.target.value)}
                />
              </Field>
              <Field label="Cách nhập">
                <Select
                  value={form.kind === "select" ? "select" : "text"}
                  disabled={saving}
                  onChange={(e) =>
                    setForm({ ...form, kind: e.target.value as CategorySpecKind })
                  }
                >
                  <option value="text">Nhập tự do</option>
                  <option value="select">Danh sách chọn</option>
                </Select>
              </Field>
            </div>

            {form.kind === "select" ? (
              <div className="space-y-2 rounded-btn border border-line bg-bg p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">Các lựa chọn</span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={addOptionRow}
                    className="rounded-btn border border-line px-2.5 py-1 text-xs font-medium hover:bg-subtle disabled:opacity-50"
                  >
                    + Thêm lựa chọn
                  </button>
                </div>
                <div className="space-y-2">
                  {form.options.map((opt, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_auto] items-center gap-2">
                      <TextInput
                        value={opt.label}
                        disabled={saving}
                        placeholder="Nhập lựa chọn (vd: Có dây)"
                        onChange={(e) => handleOptionChange(idx, { label: e.target.value })}
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => removeOptionRow(idx)}
                        className="rounded-btn border border-line px-2.5 py-2 text-xs text-danger hover:bg-subtle disabled:opacity-50"
                        aria-label="Xoá lựa chọn"
                      >
                        Xoá
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <ErrorNote message={formError} />
          </form>
        ) : null}

        {deleting ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-subtle p-3">
            <p className="text-sm">
              Xoá thông số <span className="font-semibold">{deleting.label}</span> (
              <code className="text-xs">{deleting.key}</code>)?
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={saving}
                onClick={() => setDeleting(null)}
              >
                Huỷ
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={saving}
                onClick={() => void confirmDelete()}
              >
                Xác nhận xoá
              </Button>
            </div>
          </div>
        ) : null}

        {loading ? (
          <p className="py-6 text-center text-sm text-muted">Đang tải thông số...</p>
        ) : specs.length === 0 ? (
          <div className="rounded-card border border-dashed border-line bg-bg px-4 py-8 text-center">
            <p className="text-sm text-muted">Danh mục này chưa có thông số nào.</p>
            {!form ? (
              <Button type="button" size="sm" className="mt-3" onClick={openAdd}>
                + Thêm thông số đầu tiên
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-card border border-line bg-bg">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-subtle text-left text-xs text-muted">
                  <th className="px-3 py-2.5 font-medium">Thông số</th>
                  <th className="px-3 py-2.5 font-medium">Giá trị</th>
                  <th className="px-3 py-2.5 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {specs.map((spec) => (
                  <tr key={spec.id} className="align-middle hover:bg-subtle/60">
                    <td className="px-3 py-2.5 font-medium">{spec.label}</td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {spec.kind === "select" && Array.isArray(spec.options) && spec.options.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {spec.options.map((opt) => (
                            <span
                              key={opt.value}
                              className="inline-flex items-center rounded-full border border-line bg-subtle px-2.5 py-0.5 text-xs text-ink"
                            >
                              {opt.label}
                            </span>
                          ))}
                        </div>
                      ) : (
                        "Nhập tự do"
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => openEdit(spec)}
                          className="rounded-btn border border-line px-2.5 py-1 text-xs hover:bg-subtle disabled:opacity-50"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => setDeleting(spec)}
                          className="rounded-btn border border-line px-2.5 py-1 text-xs text-danger hover:bg-subtle disabled:opacity-50"
                        >
                          Xoá
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
});
