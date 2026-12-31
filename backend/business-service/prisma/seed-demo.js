import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsvLine } from "./seed-search.js";

const data = fileURLToPath(new URL("../../ml-service/data/", import.meta.url));
const commerceFixturePath = fileURLToPath(new URL("./data/demo-commerce.json", import.meta.url));

export function loadDemoCommerceFixture(products, baskets, fixturePath = commerceFixturePath) {
  if (!fs.existsSync(fixturePath)) return null;
  const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  if (fixture.synthetic !== true || fixture.version !== "demo-commerce-v1") throw new Error("Sai phiên bản dữ liệu đơn/đánh giá demo.");
  const ids = new Set(products.map((product) => Number(product.id ?? product.product_id)));
  if (fixture.productIds.length !== ids.size || new Set(fixture.productIds).size !== ids.size
    || fixture.productIds.some((id) => !ids.has(id))) {
    throw new Error("Catalogue và dữ liệu đơn demo không khớp.");
  }
  const orderById = new Map(), purchased = new Set();
  for (const order of fixture.orders) {
    const basket = baskets.get(String(order.sourceOrderId));
    const productIds = order.items.map((item) => item.productId);
    if (!basket || orderById.has(order.sourceOrderId) || !Number.isSafeInteger(order.sourceUserId)
      || order.sourceUserId < 1 || new Set(productIds).size !== productIds.length
      || basket.length !== productIds.length || basket.some((product) => !productIds.includes(product.id))
      || order.items.some((item) => !ids.has(item.productId) || !Number.isSafeInteger(item.quantity)
        || item.quantity < 1 || !Number.isFinite(item.unitPrice) || item.unitPrice < 0)) {
      throw new Error(`Giỏ hàng demo không khớp CSV: #${order.sourceOrderId}`);
    }
    orderById.set(order.sourceOrderId, order);
    for (const item of order.items) purchased.add(`${order.sourceUserId}:${item.productId}`);
  }
  if (orderById.size !== baskets.size) throw new Error("Thiếu giỏ hàng trong dữ liệu demo.");
  const seenVotes = new Set();
  for (const vote of fixture.ratings) {
    const key = `${vote.sourceUserId}:${vote.productId}`;
    if (!purchased.has(key) || seenVotes.has(key) || !Number.isInteger(vote.score) || vote.score < 1 || vote.score > 5) {
      throw new Error("Đánh giá demo bị lặp, sai điểm hoặc chưa có giao dịch mua.");
    }
    seenVotes.add(key);
  }
  return { ...fixture, orderById };
}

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

export function requiredNumber(value, field, { integer = false, min = 0 } = {}) {
  const number = Number(value);
  if (value == null || String(value).trim() === "" || !Number.isFinite(number)
      || number < min || (integer && !Number.isSafeInteger(number))) {
    throw new Error(`Giá trị số không hợp lệ: ${field}`);
  }
  return number;
}

export function detailFor(slug, row) {
  const productId = requiredNumber(row.product_id, "product_id", { integer: true, min: 1 });
  const connectivity = row.connectivity;
  switch (slug) {
    case "chuot":
      return ["mouse", {
        productId, connectivity, handOrientation: row.hand_orientation,
        weightG: requiredNumber(row.weight_g, "weight_g", { min: 0.1 }),
        pollingRateHz: requiredNumber(row.polling_rate_hz, "polling_rate_hz", { integer: true, min: 1 }),
        switchType: row.switch, sensor: row.sensor,
      }];
    case "ban-phim":
      return ["keyboard", {
        productId, connectivity, layout: row.layout, switch: row.switch || null,
        pollingRateHz: requiredNumber(row.polling_rate_hz, "polling_rate_hz", { integer: true, min: 1 }),
        hasRapidTrigger: flag(row.has_rapid_trigger),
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
        maxLoadKg: row.max_load_kg ? requiredNumber(row.max_load_kg, "max_load_kg") : null,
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
    id: requiredNumber(row.product_id, "product_id", { integer: true, min: 1 }),
    name: row.name, categoryId: categories.get(row.category_name).id,
    brandId: brands.get(row.brand), price: requiredNumber(row.price, "price"),
    stockQuantity: requiredNumber(row.stock_quantity, "stock_quantity", { integer: true }),
    imageUrl: "", rating: requiredNumber(row.rating, "rating"),
    ratingCount: requiredNumber(row.rating_count, "rating_count", { integer: true }),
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
  const shipping = await tx.shippingMethod.findFirstOrThrow({ orderBy: { id: "asc" } });
  const baskets = new Map();
  for (const row of rows("FPGrowth_ThuongMuaKem.csv")) {
    if (row.order_id.startsWith("curation_")) continue;
    if (!baskets.has(row.order_id)) baskets.set(row.order_id, []);
    baskets.get(row.order_id).push(byId.get(Number(row.product_id)));
  }
  const commerce = loadDemoCommerceFixture(products, baskets);
  const profiles = [...new Set([
    ...views.map((v) => v.user_id),
    ...(commerce?.orders ?? []).map((order) => String(order.sourceUserId)),
    ...(commerce?.ratings ?? []).map((vote) => String(vote.sourceUserId)),
  ])];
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

  // Keep the full seeded score distribution; averages alone lose low-score outliers.
  const ratings = commerce ? commerce.ratings.map((vote) => ({
    productId: vote.productId, userId: users.get(`sample_${vote.sourceUserId}`), score: vote.score,
  })) : products.flatMap((p) => {
    const sum = Math.round(p.rating * p.ratingCount);
    return Array.from({ length: p.ratingCount }, (_, index) => ({
      productId: p.id, userId: userIds[index],
      score: Math.floor(p.rating) + Number(index < sum % p.ratingCount),
    }));
  });
  await tx.rating.createMany({ data: ratings });
  const orders = [...baskets.entries()].map(([sourceOrderId, items], index) => {
    const saved = commerce?.orderById.get(Number(sourceOrderId));
    const details = saved ? saved.items.map((item) => ({ productId: item.productId,
      price: item.unitPrice, quantity: item.quantity })) : items.map((p) => ({ productId: p.id, price: p.price, quantity: 1 }));
    return {
      ...(saved ? { id: saved.sourceOrderId } : {}),
      userId: saved ? users.get(`sample_${saved.sourceUserId}`) : userIds[index % userIds.length],
      shippingMethodId: shipping.id,
      status: "delivered", paymentStatus: "paid", shippingAddress: "Dữ liệu mô phỏng", shippingPhone: "0000000000",
      totalAmount: details.reduce((total, item) => total + item.price * item.quantity, Number(shipping.fee)),
      items: { create: details },
    };
  });
  if (commerce) {
    await tx.order.createMany({ data: orders.map(({ items: _items, ...order }) => order) });
    await tx.orderItem.createMany({ data: orders.flatMap((order) =>
      order.items.create.map((item) => ({ orderId: order.id, ...item }))) });
    await tx.$queryRaw`SELECT setval(pg_get_serial_sequence('orders', 'id'), MAX(id)) FROM orders`;
  } else {
    for (const order of orders) await tx.order.create({ data: order });
  }
  return { products: products.length, orders: orders.length, views: views.length };
}
