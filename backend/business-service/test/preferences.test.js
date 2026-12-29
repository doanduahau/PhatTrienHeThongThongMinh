import assert from "node:assert/strict";
import { after, test } from "node:test";
import { prisma } from "../src/clients/prisma.client.js";
import { mlClient } from "../src/clients/ml.client.js";
import { preferenceSchema, savedPreferenceSchema } from "../src/validators/preference.validator.js";
import { rankPreferenceProducts, savePreferences, getPreferenceOptions } from "../src/services/preference.service.js";
import { getForYou } from "../src/services/recommendation.service.js";

after(async () => prisma.$disconnect());
const stub = (t, target, method, implementation) => {
  const original = target[method];
  const mock = t.mock.fn(implementation);
  target[method] = mock;
  t.after(() => { target[method] = original; });
  return mock;
};

test("every choice can be omitted; reject reversed budgets and wrong category attributes", () => {
  assert.deepEqual(preferenceSchema.parse({}), {});
  assert.equal(preferenceSchema.safeParse({ categorySlug: "chuot" }).success, true);
  assert.equal(preferenceSchema.safeParse({ categorySlug: "chuot", attributes: { connectivity: "wireless" } }).success, true);
  for (const data of [
    { budgetMin: 1000, budgetMax: 0 }, { budgetMax: "1000" }, { budgetMin: null },
    { categorySlug: "chuot", attributes: { layout: "TKL" } },
    { attributes: { hasMic: true } }, { categorySlug: "tai-nghe", attributes: { hasMic: "false" } },
    { categorySlug: "constructor", attributes: { connectivity: "wireless" } },
  ]) assert.equal(preferenceSchema.safeParse(data).success, false);
});

test("tri-mode products satisfy wired and wireless connection preferences", () => {
  const products = ["wired", "tri_mode"].map((connectivity, i) => ({ id: i + 1, price: 500, category: { slug: "chuot" }, mouse: { connectivity } }));
  assert.equal(rankPreferenceProducts(products, { categorySlug: "chuot", attributes: { connectivity: "wireless" } }, 8)[0].id, 2);
});

test("ranking honors category/budget and ranks attribute matches ahead of high ratings", () => {
  const product = (id, price, rating, connectivity, slug = "chuot") => ({ id, price, rating, stockQuantity: 1, category: { slug }, mouse: { connectivity } });
  const items = rankPreferenceProducts([
    product(1, 500, 5, "wired"), product(2, 500, 2, "wireless"),
    product(3, 1500, 5, "wireless"), product(4, 500, 5, "wireless", "ban-phim"),
  ], { categorySlug: "chuot", budgetMax: 1000, attributes: { connectivity: "wireless" } }, 8);
  assert.deepEqual(items.map((item) => item.id), [2, 1]);
  assert.equal(items[0].score, 1);
  assert.equal("mouse" in items[0], false);
});

test("explicit false is a real preference; budget with no matching products stays empty", () => {
  const products = [true, false].map((hasMic, i) => ({ id: i + 1, price: 500, category: { slug: "tai-nghe" }, headphone: { hasMic } }));
  assert.equal(rankPreferenceProducts(products, { categorySlug: "tai-nghe", attributes: { hasMic: false } }, 8)[0].id, 2);
  assert.deepEqual(rankPreferenceProducts(products, { budgetMax: 100 }, 8), []);
});

test("skip saves an empty profile and marks onboarding completed", async (t) => {
  const update = stub(t, prisma.user, "update", async ({ data }) => ({ recommendationPreferences: data.recommendationPreferences }));
  assert.deepEqual(await savePreferences(1, {}), { completed: true, preferences: {} });
  assert.equal(update.mock.calls[0].arguments[0].data.preferencesCompletedAt instanceof Date, true);
});

test("options show only attributes supported by active catalog and non-overlapping budgets", async (t) => {
  stub(t, prisma.category, "findMany", async () => [{ slug: "chuot", name: "Chuột", products: [100000, 400000, 800000, 2000000].map((price) => ({ price, mouse: { connectivity: "wireless" } })) }]);
  const { categories: [category] } = await getPreferenceOptions();
  assert.deepEqual(category.attributes.map((attr) => attr.key), ["connectivity"]);
  assert.deepEqual(category.attributes[0].options.map((option) => option.value), ["wireless"]);
  assert.equal(category.budgetOptions[1].min, category.budgetOptions[0].max + 1);
});

test("new users receive preferences without calling ML; skipped users receive fallback", async (t) => {
  let preferences = { categorySlug: "chuot", budgetMax: 1000 };
  stub(t, prisma.user, "findUnique", async () => ({ recommendationPreferences: preferences, preferencesCompletedAt: new Date() }));
  stub(t, prisma.productView, "findFirst", async () => null);
  stub(t, prisma.product, "findMany", async () => [{ id: 1, price: 500, rating: 4, category: { slug: "chuot" } }]);
  const ml = stub(t, mlClient, "personalized", async () => { throw new Error("ML should not be called"); });
  assert.equal((await getForYou(1)).source, "preferences");
  preferences = {};
  assert.equal((await getForYou(1)).source, "fallback");
  assert.equal(ml.mock.callCount(), 0);
});

test("saved category budget does not leak to an explicitly requested unrelated category", async (t) => {
  stub(t, prisma.user, "findUnique", async () => ({ recommendationPreferences: { categorySlug: "chuot", budgetMax: 1000 } }));
  stub(t, prisma.productView, "findFirst", async () => null);
  const query = stub(t, prisma.product, "findMany", async () => []);
  assert.equal((await getForYou(1, 8, ["ghe"])).source, "fallback");
  assert.deepEqual(query.mock.calls[0].arguments[0].where.category, { slug: { in: ["ghe"] } });
  assert.equal(query.mock.calls[0].arguments[0].where.price, undefined);
});

test("users with recent views keep the existing personalized ML path", async (t) => {
  stub(t, prisma.user, "findUnique", async () => ({ recommendationPreferences: { categorySlug: "chuot" } }));
  stub(t, prisma.productView, "findFirst", async () => ({ id: 1 }));
  stub(t, mlClient, "personalized", async () => ({ model: "cosine_kmeans", items: [{ product_id: "7", score: 0.9 }] }));
  stub(t, prisma.product, "findMany", async () => [{ id: 7, category: { slug: "chuot" } }]);
  const result = await getForYou(1);
  assert.equal(result.source, "ml");
  assert.equal(result.items[0].id, 7);
});

test("multiple saved categories keep separate budgets and share recommendation slots", async (t) => {
  const mouse = { categorySlug: "chuot", budgetMax: 1000, attributes: { connectivity: "wireless" } };
  const keyboard = { categorySlug: "ban-phim", budgetMin: 2000, attributes: { layout: "TKL" } };
  const preferences = savedPreferenceSchema.parse({ categories: [mouse, keyboard] });
  assert.equal(savedPreferenceSchema.safeParse({ categories: [mouse, mouse] }).success, false);
  assert.equal(savedPreferenceSchema.safeParse({ categories: [{ ...keyboard, categorySlug: "chuot" }] }).success, false);

  stub(t, prisma.category, "count", async () => 2);
  stub(t, prisma.user, "update", async ({ data }) => data);
  assert.deepEqual(await savePreferences(1, preferences), { completed: true, preferences });
  stub(t, prisma.user, "findUnique", async () => ({ recommendationPreferences: preferences }));
  stub(t, prisma.productView, "findFirst", async () => null);
  const query = stub(t, prisma.product, "findMany", async ({ where }) => {
    const slug = where.category.slug;
    const offset = slug === "chuot" ? 0 : 10;
    return [1, 2].map((id) => ({ id: offset + id, price: offset ? 2500 : 500, category: { slug } }));
  });
  const result = await getForYou(1, 3);
  assert.equal(result.source, "preferences");
  assert.deepEqual(result.items.map(({ id, rank }) => [id, rank]), [[1, 1], [11, 2], [2, 3]]);
  assert.deepEqual(query.mock.calls.map(({ arguments: [input] }) => input.where.price), [{ lte: 1000 }, { gte: 2000 }]);
  assert.deepEqual((await getForYou(1, 3, ["ban-phim"])).items.map(({ id }) => id), [11, 12]);
});
