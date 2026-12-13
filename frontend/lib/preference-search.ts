import type { PreferenceOptions, ShoppingPreferences } from "./types";

export function preferenceReturnPath(requested: string | null) {
  return requested && /^\/[a-z0-9\-/]*(\?.*)?$/i.test(requested) && !requested.startsWith("/so-thich")
    ? requested : "/";
}

export function hasPreferenceChoices(preferences: ShoppingPreferences) {
  return Boolean(preferences.categorySlug || preferences.budgetMin !== undefined || preferences.budgetMax !== undefined
    || Object.keys(preferences.attributes ?? {}).length);
}

/** Keep exact selections alongside the readable query; no language inference is needed. */
export function preferenceSearchParams(preferences: ShoppingPreferences, options: PreferenceOptions | null) {
  const category = options?.categories.find((item) => item.slug === preferences.categorySlug);
  if (!category) return null;
  const parts = [category.name.toLowerCase()];
  if (preferences.budgetMin !== undefined) parts.push(`từ ${preferences.budgetMin} đồng`);
  if (preferences.budgetMax !== undefined) parts.push(`đến ${preferences.budgetMax} đồng`);
  const attributes = preferences.attributes ?? {};
  const text: Record<string, Record<string, string>> = {
    connectivity: { wired: "có dây", wireless: "không dây", tri_mode: "3 chế độ", "wired_3.5mm": "có dây 3.5mm", "wireless_2.4g": "không dây 2.4GHz", bluetooth: "Bluetooth" },
    handOrientation: { symmetrical: "đối xứng", ergonomic: "công thái học" },
    headphoneType: { over_ear: "chụp tai", in_ear: "nhét tai", on_ear: "ôm tai" },
    supportMacos: { true: "hỗ trợ macOS", false: "không hỗ trợ macOS" },
    hasMic: { true: "có micro", false: "không có micro" },
    hasAnc: { true: "có chống ồn ANC", false: "không có chống ồn ANC" },
  };
  for (const [key, value] of Object.entries(attributes)) {
    const phrase = text[key]?.[String(value)];
    if (phrase) parts.push(phrase);
    else if (key === "layout") parts.push(`layout ${value}`);
    else if (key === "size") parts.push(`cỡ ${value}`);
  }
  return { q: parts.join(", "), preferences: JSON.stringify(preferences) };
}
