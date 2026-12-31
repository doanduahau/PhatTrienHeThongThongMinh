const SETUP_TYPES = [
  { value: "chair", label: "Ghế" },
  { value: "desk", label: "Bàn" },
  { value: "arm", label: "Arm màn hình" },
  { value: "accessory", label: "Phụ kiện" },
];

const CONNECTIVITY_GEAR = [
  { value: "wired", label: "Có dây" },
  { value: "wireless", label: "Không dây" },
  { value: "tri_mode", label: "3 chế độ" },
];

const CONNECTIVITY_AUDIO = [
  { value: "wired_3.5mm", label: "Có dây 3.5mm" },
  { value: "wireless_2.4g", label: "Không dây 2.4GHz" },
  { value: "bluetooth", label: "Bluetooth" },
];

const BOOLEAN_SELECT_OPTIONS = [
  { value: "true", label: "Có" },
  { value: "false", label: "Không" },
];

export const DEFAULT_SPECS_BY_SLUG = {
  chuot: [
    { key: "connectivity", label: "Kết nối", kind: "select", required: true, options: CONNECTIVITY_GEAR },
    {
      key: "handOrientation",
      label: "Form dáng",
      kind: "select",
      required: true,
      options: [
        { value: "symmetrical", label: "Đối xứng" },
        { value: "ergonomic", label: "Công thái học" },
      ],
    },
    { key: "weightG", label: "Trọng lượng (g)", kind: "number", required: true },
    {
      key: "pollingRateHz",
      label: "Polling rate (Hz)",
      kind: "select",
      required: false,
      options: [125, 1000, 2000, 4000, 8000].map((v) => ({ value: String(v), label: `${v}Hz` })),
    },
    { key: "switchType", label: "Loại switch", kind: "text", required: false },
    { key: "sensor", label: "Cảm biến", kind: "text", required: false },
  ],
  "ban-phim": [
    { key: "connectivity", label: "Kết nối", kind: "select", required: true, options: CONNECTIVITY_GEAR },
    {
      key: "layout",
      label: "Layout",
      kind: "select",
      required: true,
      options: ["60%", "65%", "75%", "TKL", "Fullsize"].map((v) => ({ value: v, label: v })),
    },
    {
      key: "pollingRateHz",
      label: "Polling rate (Hz)",
      kind: "select",
      required: false,
      options: [1000, 2000, 4000, 8000].map((v) => ({ value: String(v), label: `${v}Hz` })),
    },
    { key: "hasRapidTrigger", label: "Rapid Trigger", kind: "select", required: false, options: BOOLEAN_SELECT_OPTIONS },
    { key: "hasHotswap", label: "Hotswap", kind: "select", required: false, options: BOOLEAN_SELECT_OPTIONS },
    { key: "supportMacos", label: "Hỗ trợ macOS", kind: "select", required: false, options: BOOLEAN_SELECT_OPTIONS },
    { key: "switch", label: "Switch", kind: "text", required: false },
  ],
  "tai-nghe": [
    { key: "connectivity", label: "Kết nối", kind: "select", required: true, options: CONNECTIVITY_AUDIO },
    {
      key: "headphoneType",
      label: "Kiểu dáng",
      kind: "select",
      required: true,
      options: [
        { value: "over_ear", label: "Chụp tai" },
        { value: "in_ear", label: "Nhét tai" },
        { value: "on_ear", label: "Ôm tai" },
      ],
    },
    { key: "hasMic", label: "Có micro", kind: "select", required: false, options: BOOLEAN_SELECT_OPTIONS },
    { key: "hasAnc", label: "Chống ồn ANC", kind: "select", required: false, options: BOOLEAN_SELECT_OPTIONS },
  ],
  soundcard: [
    {
      key: "connectivity",
      label: "Kết nối",
      kind: "select",
      required: true,
      defaultValue: "wired_3.5mm",
      options: CONNECTIVITY_AUDIO,
    },
  ],
  "lot-chuot": [
    {
      key: "padType",
      label: "Loại lót",
      kind: "select",
      required: false,
      options: [
        { value: "control", label: "Control" },
        { value: "speed", label: "Speed" },
        { value: "hybrid", label: "Hybrid" },
      ],
    },
    {
      key: "size",
      label: "Kích thước",
      kind: "select",
      required: false,
      options: ["XL", "L", "M"].map((v) => ({ value: v, label: v })),
    },
    {
      key: "surface",
      label: "Bề mặt",
      kind: "select",
      required: false,
      options: [
        { value: "cloth", label: "Vải" },
        { value: "hybrid", label: "Lai" },
        { value: "glass", label: "Kính" },
      ],
    },
    {
      key: "speed",
      label: "Tốc độ trượt",
      kind: "select",
      required: false,
      options: [
        { value: "fast", label: "Nhanh" },
        { value: "medium", label: "Vừa" },
        { value: "slow", label: "Chậm" },
      ],
    },
    {
      key: "mouseControl",
      label: "Độ kiểm soát",
      kind: "select",
      required: false,
      options: [
        { value: "high", label: "Cao" },
        { value: "medium", label: "Trung bình" },
        { value: "low", label: "Thấp" },
      ],
    },
    {
      key: "base",
      label: "Đế",
      kind: "select",
      required: false,
      options: [
        { value: "rubber", label: "Cao su" },
        { value: "poron", label: "Poron" },
        { value: "silicone", label: "Silicone" },
      ],
    },
  ],
  setup: [
    { key: "setupCategory", label: "Loại", kind: "select", required: true, options: SETUP_TYPES },
    { key: "maxLoadKg", label: "Tải trọng (kg)", kind: "number", required: false },
  ],
  ghe: [
    { key: "setupCategory", label: "Loại", kind: "select", required: true, defaultValue: "chair", options: SETUP_TYPES },
    { key: "maxLoadKg", label: "Tải trọng (kg)", kind: "number", required: false },
  ],
  ban: [
    { key: "setupCategory", label: "Loại", kind: "select", required: true, defaultValue: "desk", options: SETUP_TYPES },
    { key: "maxLoadKg", label: "Tải trọng (kg)", kind: "number", required: false },
  ],
  "arm-man-hinh": [
    { key: "setupCategory", label: "Loại", kind: "select", required: true, defaultValue: "arm", options: SETUP_TYPES },
    { key: "maxLoadKg", label: "Tải trọng (kg)", kind: "number", required: false },
  ],
  "phu-kien-cong-thai-hoc": [
    { key: "setupCategory", label: "Loại", kind: "select", required: true, defaultValue: "accessory", options: SETUP_TYPES },
    { key: "maxLoadKg", label: "Tải trọng (kg)", kind: "number", required: false },
  ],
};

/**
 * Seed thông số mặc định vào bảng category_specs cho mọi danh mục đã có trong DB.
 * Dùng upsert theo (categoryId, key) để an toàn khi chạy lại nhiều lần.
 */
export async function seedCategorySpecs(prisma) {
  const categories = await prisma.category.findMany({
    select: { id: true, slug: true },
  });

  let upserted = 0;
  for (const cat of categories) {
    const specs = DEFAULT_SPECS_BY_SLUG[cat.slug];
    if (!specs?.length) continue;

    for (let index = 0; index < specs.length; index += 1) {
      const spec = specs[index];
      await prisma.categorySpec.upsert({
        where: { categoryId_key: { categoryId: cat.id, key: spec.key } },
        update: {},
        create: {
          categoryId: cat.id,
          key: spec.key,
          label: spec.label,
          kind: spec.kind,
          required: Boolean(spec.required),
          options: spec.kind === "select" ? (spec.options ?? []) : null,
          defaultValue: spec.defaultValue !== undefined ? spec.defaultValue : null,
          sortOrder: index,
        },
      });
      upserted += 1;
    }
  }

  return upserted;
}
