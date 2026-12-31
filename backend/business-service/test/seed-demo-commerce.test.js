import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { seedDemo, loadDemoCommerceFixture, detailFor, requiredNumber } from "../prisma/seed-demo.js";
import { parseCsvLine } from "../prisma/seed-search.js";
import { parseDetail, parseDetailWithSpecs } from "../src/utils/productDetail.js";

function csv(filename) {
  const text = fs.readFileSync(new URL(`../../ml-service/data/${filename}`, import.meta.url), "utf8");
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const keys = parseCsvLine(header);
  return lines.map((line) => Object.fromEntries(parseCsvLine(line).map((value, index) => [keys[index], value])));
}

test("fresh demo seed restores purchased quantities and exact star distributions with remapped sample users", async () => {
  const catalog = csv("DecisionTree_SanPhamNoiBat.csv");
  const slugs = { "Chuột": "chuot", "Bàn phím": "ban-phim", "Tai nghe": "tai-nghe", Soundcard: "soundcard",
    "Ghế": "ghe", "Bàn": "ban", "Arm màn hình": "arm-man-hinh", "Phụ kiện công thái học": "phu-kien-cong-thai-hoc", "Lót chuột": "lot-chuot" };
  const categories = [...new Map(catalog.map((row) => [row.category_name,
    { id: Number(row.category_id), name: row.category_name, slug: slugs[row.category_name] }])).values()];
  const brands = [...new Set(catalog.map((row) => row.brand))].map((name, index) => ({ id: index + 1, name }));
  const saved = {};
  const capture = (name) => ({ createMany: async ({ data }) => { saved[name] = data; return { count: data.length }; } });
  const tx = {
    category: { findMany: async () => categories },
    brand: { createMany: async () => ({}), findMany: async () => brands },
    product: capture("products"), productView: capture("views"), rating: capture("ratings"),
    mouse: capture("mice"), keyboard: capture("keyboards"), headphone: capture("headphones"),
    setup: capture("setups"), mousepad: capture("mousepads"),
    user: { createManyAndReturn: async ({ data }) => data.map((user, index) => ({ ...user, id: 1000 + index })) },
    shippingMethod: { findFirstOrThrow: async () => ({ id: "VC-0001", fee: 30000 }) },
    order: capture("orders"), orderItem: capture("items"), $queryRaw: async () => [],
  };
  await seedDemo(tx);
  assert.equal(saved.products.length, 946);
  assert.equal(saved.orders.length, 738);
  assert.equal(saved.items.length, 3622);
  assert.equal(saved.ratings.length, 3615);
  assert.equal(saved.items.reduce((sum, item) => sum + item.quantity, 0), 8072);
  const orders = new Map(saved.orders.map((order) => [order.id, order]));
  const purchases = new Set(saved.items.map((item) => `${orders.get(item.orderId).userId}:${item.productId}`));
  for (const rating of saved.ratings) {
    assert.ok(rating.userId >= 1000);
    assert.ok(purchases.has(`${rating.userId}:${rating.productId}`));
  }
  for (const product of saved.products) {
    const votes = saved.ratings.filter((vote) => vote.productId === product.id);
    assert.equal(votes.length, product.ratingCount);
    const average = votes.reduce((sum, vote) => sum + vote.score, 0) / votes.length;
    assert.ok(Math.abs(average - product.rating) < 1e-8);
  }
  for (const order of saved.orders) {
    const subtotal = saved.items.filter((item) => item.orderId === order.id)
      .reduce((sum, item) => sum + item.price * item.quantity, 0);
    assert.equal(order.totalAmount, subtotal + 30000);
  }
});

test("demo commerce fixture refuses a catalog from another dataset", () => {
  assert.throws(() => loadDemoCommerceFixture([{ id: 999999 }], new Map()), /Catalogue/);
});

test("required numeric fields reject blanks and invalid integer values", () => {
  for (const value of ["", " ", undefined, "NaN", "Infinity", "-1"]) {
    assert.throws(() => requiredNumber(value, "test"));
  }
  assert.throws(() => requiredNumber("1.5", "test", { integer: true }));
  assert.throws(() => detailFor("chuot", { product_id: "1", weight_g: "", polling_rate_hz: "1000" }));
});

test("monitor arms preserve fractional load capacities in seed and admin mappings", () => {
  const [model, detail] = detailFor("arm-man-hinh", { product_id: "775", max_load_kg: "6.5" });
  assert.equal(model, "setup");
  assert.equal(detail.maxLoadKg, 6.5);
  const input = { setupCategory: "arm", maxLoadKg: 6.5 };
  assert.equal(parseDetail("arm-man-hinh", input).data.maxLoadKg, 6.5);
  const parsed = parseDetailWithSpecs("arm-man-hinh", input, [
    { key: "setupCategory", label: "Loại", kind: "select", required: true,
      options: [{ value: "arm", label: "Arm" }] },
    { key: "maxLoadKg", kind: "number", required: false },
  ]);
  assert.equal(parsed.tableData.maxLoadKg, 6.5);
});
