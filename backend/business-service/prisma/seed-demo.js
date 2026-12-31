import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsvLine } from "./seed-search.js";

const data = fileURLToPath(new URL("../../ml-service/data/", import.meta.url));

function rows(file) {
  const text = fs.readFileSync(path.join(data, file), "utf8").replace(/^\uFEFF/, "");
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const keys = parseCsvLine(header);
  return lines.filter((line) => line.trim()).map((line) => {
    const values = parseCsvLine(line);
    if (keys.length !== values.length) throw new Error(`Sai số cột trong ${file}`);
    return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
  });
}

const setupTypes = {
  ghe: "chair", ban: "desk", "arm-man-hinh": "arm", "phu-kien-cong-thai-hoc": "accessory",
};
const flag = (value) => value?.toLowerCase() === "true";

function detailFor(slug, row) {
  const productId = Number(row.product_id);
  const connectivity = row.connectivity;
  switch (slug) {
    case "chuot":
      return ["mouse", {
        productId, connectivity, handOrientation: row.hand_orientation, weightG: Number(row.weight_g),
        pollingRateHz: Number(row.polling_rate_hz), switchType: row.switch, sensor: row.sensor,
      }];
    case "ban-phim":
      return ["keyboard", {
        productId, connectivity, layout: row.layout, switch: row.switch || null,
        pollingRateHz: Number(row.polling_rate_hz), hasRapidTrigger: flag(row.has_rapid_trigger),
        hasHotswap: flag(row.has_hotswap), supportMacos: flag(row.support_macos),
      }];
    case "tai-nghe":
      return ["headphone", {
        productId, connectivity, headphoneType: row.headphone_type,
        hasMic: flag(row.has_mic), hasAnc: flag(row.has_anc),
      }];
    case "soundcard":
      return ["headphone", { productId, connectivity: "unknown", headphoneType: "soundcard", hasMic: false }];
    case "lot-chuot":
      return ["mousepad", {
        productId, padType: row.pad_type || null, mouseControl: row.mouse_control || null,
        speed: row.speed || null, size: row.size,
      }];
    default:
      if (!setupTypes[slug]) throw new Error(`Danh mục chưa hỗ trợ: ${slug}`);
      return ["setup", {
        productId, setupCategory: setupTypes[slug],
        maxLoadKg: row.max_load_kg ? Number(row.max_load_kg) : null,
      }];
  }
}

// Chỉ dùng cho CSDL demo mới. Giữ đúng mã sản phẩm mà các mô hình đã học.
export async function seedDemo(tx) {
  const catalog = rows("DecisionTree_SanPhamNoiBat.csv");
  const categories = new Map((await tx.category.findMany()).map((c) => [c.name, c]));
  const names = [...new Set(catalog.map((p) => p.brand))];
  await tx.brand.createMany({ data: names.map((name) => ({ name })), skipDuplicates: true });
  const brands = new Map((await tx.brand.findMany()).map((b) => [b.name, b.id]));
  const products = catalog.map((row) => ({
    id: Number(row.product_id), name: row.name, categoryId: categories.get(row.category_name).id,
    brandId: brands.get(row.brand), price: Number(row.price), stockQuantity: Number(row.stock_quantity),
    imageUrl: "", rating: Number(row.rating), ratingCount: Number(row.rating_count),
  }));
  const byId = new Map(products.map((p) => [p.id, p]));
  const details = new Map();
  const seen = new Set();
  for (const file of fs.readdirSync(path.join(data, "products")).filter((s) => s.endsWith(".csv"))) {
    for (const row of rows(path.join("products", file))) {
      const product = byId.get(Number(row.product_id));
      const category = categories.get(row.category);
      if (!product || seen.has(product.id) || product.categoryId !== category?.id) {
        throw new Error(`Dữ liệu sản phẩm không khớp: ${file} #${row.product_id}`);
      }
      seen.add(product.id);
      product.color = row.color || null;
      const [table, detail] = detailFor(category.slug, row);
      if (!details.has(table)) details.set(table, []);
      details.get(table).push(detail);
    }
  }
  if (!products.length || seen.size !== products.length) throw new Error("Thiếu chi tiết sản phẩm mẫu.");
  await tx.product.createMany({ data: products });
  await tx.$queryRaw`SELECT setval(pg_get_serial_sequence('products', 'id'), MAX(id)) FROM products`;
  for (const [table, records] of details) await tx[table].createMany({ data: records });

  // Dữ liệu mô phỏng tách khỏi các tài khoản trình diễn để thử được cả trường hợp bắt đầu lạnh.
  const views = rows("CosineKMeans_GoiYChoBan.csv");
  const profiles = [...new Set(views.map((v) => v.user_id))];
  const accounts = await tx.user.createManyAndReturn({
    data: profiles.map((key) => ({
      username: `sample_${key}`, email: `sample_${key}@example.invalid`, password: "!", isLocked: true,
    })),
    select: { id: true, username: true },
  });
  const users = new Map(accounts.map((a) => [a.username, a.id]));
  const userIds = profiles.map((key) => users.get(`sample_${key}`));
  await tx.productView.createMany({
    data: views.map((v) => ({
      productId: Number(v.product_id), userId: users.get(`sample_${v.user_id}`), viewCount: Number(v.weight),
    })),
  });

  // Khôi phục phân bố điểm mẫu từ tổng và số lượt chấm, không gán cho khách thật.
  const ratings = products.flatMap((p) => {
    const sum = Math.round(p.rating * p.ratingCount);
    return Array.from({ length: p.ratingCount }, (_, index) => ({
      productId: p.id, userId: userIds[index],
      score: Math.floor(p.rating) + Number(index < sum % p.ratingCount),
    }));
  });
  await tx.rating.createMany({ data: ratings });
  const shipping = await tx.shippingMethod.findFirstOrThrow({ orderBy: { id: "asc" } });
  const baskets = new Map();
  for (const row of rows("FPGrowth_ThuongMuaKem.csv")) {
    if (row.order_id.startsWith("curation_")) continue;
    if (!baskets.has(row.order_id)) baskets.set(row.order_id, []);
    baskets.get(row.order_id).push(byId.get(Number(row.product_id)));
  }
  const orders = [...baskets.values()].map((items, index) => ({
    userId: userIds[index % userIds.length], shippingMethodId: shipping.id,
    status: "delivered", paymentStatus: "paid", shippingAddress: "Dữ liệu mô phỏng", shippingPhone: "0000000000",
    totalAmount: items.reduce((total, p) => total + p.price, Number(shipping.fee)),
    items: { create: items.map((p) => ({ productId: p.id, price: p.price, quantity: 1 })) },
  }));
  for (const order of orders) await tx.order.create({ data: order });
  return { products: products.length, orders: orders.length, views: views.length };
}
