import { pathToFileURL } from "node:url";
import { prisma } from "../src/clients/prisma.client.js";

export const DEFAULT_PREFERENCE_TAGS = [
  { slug: "game_cs2_valorant", name: "Game FPS" },
  { slug: "game_moba", name: "Game MOBA" },
  { slug: "van_phong_lam_viec", name: "Văn phòng và làm việc" },
  { slug: "setup_cong_thai_hoc", name: "Công thái học" },
  { slug: "setup_toi_gian_minimalism", name: "Setup tối giản" },
  { slug: "setup_rgb", name: "Setup RGB" },
  { slug: "ket_noi_khong_day", name: "Kết nối không dây" },
  { slug: "ket_noi_da_thiet_bi", name: "Kết nối đa thiết bị" },
  { slug: "am_thanh", name: "Âm thanh" },
  { slug: "dieu_khien_chuot_ban_phim", name: "Chuột, bàn phím và lót chuột" },
];

const OFFICE_SETUP_SLUGS = new Set(["ghe", "ban", "arm-man-hinh", "phu-kien-cong-thai-hoc"]);
const AUDIO_SLUGS = new Set(["tai-nghe", "soundcard"]);
const INPUT_SLUGS = new Set(["chuot", "ban-phim", "lot-chuot"]);

export function matchPreferenceTagSlugs(product) {
  const matched = new Set();
  const cat = product.category?.slug ?? "";
  const name = String(product.name ?? "").toLowerCase();
  const color = String(product.color ?? "").toLowerCase();
  const { mouse, keyboard, headphone } = product;

  // 1. Game FPS
  const isFpsMouse =
    Boolean(mouse) &&
    (Number(mouse.pollingRateHz ?? 0) >= 1000 ||
      Number(mouse.weightG ?? 999) <= 65 ||
      /fps|esport|superlight|viper|deathadder|zowie|pulsar|lamzu|sora|beast|maya|op1|xm2/.test(name));
  const isFpsKeyboard =
    Boolean(keyboard) &&
    (Boolean(keyboard.hasRapidTrigger) ||
      Number(keyboard.pollingRateHz ?? 0) >= 1000 ||
      /\bhe\b|magnetic|rapid|wooting|esport|gaming/.test(name));
  const isFpsHeadphone =
    cat === "tai-nghe" &&
    (headphone?.headphoneType === "in_ear" ||
      (Boolean(headphone?.hasMic) && /gaming|cloud|blackshark|barracuda|g pro|arctis|iem/.test(name)));
  if (isFpsMouse || isFpsKeyboard || isFpsHeadphone || cat === "lot-chuot") {
    matched.add("game_cs2_valorant");
  }

  // 2. Game MOBA
  const isMobaMouse =
    cat === "chuot" &&
    (Number(mouse?.pollingRateHz ?? 0) >= 1000 ||
      /gaming|moba|razer|logitech g|steelseries|corsair|rog|hyperx|pulsar|lamzu/.test(name));
  const isMobaKeyboard =
    cat === "ban-phim" &&
    (["75%", "TKL", "Fullsize"].includes(keyboard?.layout ?? "") ||
      Number(keyboard?.pollingRateHz ?? 0) >= 1000);
  if (isMobaMouse || isMobaKeyboard || cat === "lot-chuot" || (cat === "tai-nghe" && headphone?.hasMic)) {
    matched.add("game_moba");
  }

  // 3. Văn phòng và làm việc
  const isOfficeMouse =
    Boolean(mouse) &&
    (mouse.handOrientation === "ergonomic" ||
      mouse.connectivity === "tri_mode" ||
      /mx |master|anywhere|lift|vertical|silent|ergo|office|văn phòng|van phong/.test(name));
  const isOfficeKeyboard =
    Boolean(keyboard) &&
    (Boolean(keyboard.supportMacos) ||
      keyboard.layout === "Fullsize" ||
      /low profile|silent|office|mac|keychron|nuphy|lofree/.test(name));
  const isOfficeHeadphone =
    Boolean(headphone) && (Boolean(headphone.hasAnc) || headphone.connectivity === "bluetooth");
  if (OFFICE_SETUP_SLUGS.has(cat) || isOfficeMouse || isOfficeKeyboard || isOfficeHeadphone) {
    matched.add("van_phong_lam_viec");
  }

  // 4. Công thái học
  if (
    OFFICE_SETUP_SLUGS.has(cat) ||
    mouse?.handOrientation === "ergonomic" ||
    /ergo|vertical|công thái học|cong thai hoc|kê tay|ke tay|nâng hạ|nang ha/.test(name)
  ) {
    matched.add("setup_cong_thai_hoc");
  }

  // 5. Setup tối giản
  const isWireless =
    ["wireless", "tri_mode"].includes(mouse?.connectivity ?? "") ||
    ["wireless", "tri_mode"].includes(keyboard?.connectivity ?? "") ||
    ["wireless_2.4g", "bluetooth"].includes(headphone?.connectivity ?? "") ||
    /wireless|bluetooth|không dây|khong day|2\.4g|tri-mode|tri mode/.test(name);
  const isNeutralColor =
    /trắng|trang|đen|den|xám|xam|bạc|bac|beige|kem|white|black|gray|grey|silver/.test(color);
  const isRgb = /rgb|led|chroma|aura|lightsync|prism|backlit/.test(name);
  if (
    (["ban", "arm-man-hinh", "phu-kien-cong-thai-hoc"].includes(cat) || isWireless || isNeutralColor) &&
    !isRgb
  ) {
    matched.add("setup_toi_gian_minimalism");
  }

  // 6. Setup RGB
  if (isRgb || (cat === "ban-phim" && (keyboard?.hasHotswap || keyboard?.hasRapidTrigger))) {
    matched.add("setup_rgb");
  }

  // 7. Kết nối không dây
  if (isWireless) {
    matched.add("ket_noi_khong_day");
  }

  // 8. Kết nối đa thiết bị
  const isMultiDevice =
    mouse?.connectivity === "tri_mode" ||
    keyboard?.connectivity === "tri_mode" ||
    Boolean(keyboard?.supportMacos) ||
    headphone?.connectivity === "bluetooth" ||
    /tri-mode|tri mode|3 mode|multi|bluetooth|mac/.test(name);
  if (isMultiDevice) {
    matched.add("ket_noi_da_thiet_bi");
  }

  // 9. Âm thanh
  if (AUDIO_SLUGS.has(cat)) {
    matched.add("am_thanh");
  }

  // 10. Chuột, bàn phím và lót chuột
  if (INPUT_SLUGS.has(cat)) {
    matched.add("dieu_khien_chuot_ban_phim");
  }

  return [...matched];
}

export async function seedPreferenceTags(client = prisma) {
  const tagBySlug = new Map();
  for (const tag of DEFAULT_PREFERENCE_TAGS) {
    const upserted = await client.tag.upsert({
      where: { slug: tag.slug },
      update: { name: tag.name },
      create: tag,
    });
    tagBySlug.set(upserted.slug, upserted.id);
  }

  const products = await client.product.findMany({
    where: { isActive: true },
    include: {
      category: { select: { slug: true } },
      mouse: true,
      keyboard: true,
      headphone: true,
      setup: true,
      mousepad: true,
    },
  });

  const rows = [];
  const countBySlug = Object.fromEntries(DEFAULT_PREFERENCE_TAGS.map((t) => [t.slug, 0]));

  for (const product of products) {
    const slugs = matchPreferenceTagSlugs(product);
    for (const slug of slugs) {
      const tagId = tagBySlug.get(slug);
      if (tagId) {
        rows.push({ productId: product.id, tagId });
        countBySlug[slug] += 1;
      }
    }
  }

  let inserted = 0;
  const CHUNK_SIZE = 500;
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const res = await client.productTag.createMany({
      data: rows.slice(i, i + CHUNK_SIZE),
      skipDuplicates: true,
    });
    inserted += res.count;
  }

  const [totalTags, totalProductTags] = await Promise.all([
    client.tag.count(),
    client.productTag.count(),
  ]);

  return {
    totalTags,
    totalProductTags,
    activeProductsScanned: products.length,
    newlyInsertedLinks: inserted,
    countBySlug,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  seedPreferenceTags(prisma)
    .then((summary) => {
      console.log("[SEED TAGS] Hoàn tất:", JSON.stringify(summary, null, 2));
    })
    .catch((error) => {
      console.error("[SEED TAGS] Thất bại:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
