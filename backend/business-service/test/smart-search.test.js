import assert from "node:assert/strict";
import { after, test } from "node:test";
import { prisma } from "../src/clients/prisma.client.js";
import { mlClient } from "../src/clients/ml.client.js";
import { buildSmartSearchWhere, smartSearch } from "../src/services/smartSearch.service.js";
import { smartSearchQuerySchema } from "../src/validators/recommendation.validator.js";

after(async () => prisma.$disconnect());
const replace = (t, target, key, value) => {
  const original = target[key];
  target[key] = value;
  t.after(() => { target[key] = original; });
};

test("onboarding search validates structured choices and rejects malformed input", () => {
  const preferences = { categorySlug: "tai-nghe", attributes: { hasMic: false } };
  assert.deepEqual(smartSearchQuerySchema.parse({ q: "tai nghe không micro", preferences: JSON.stringify(preferences) }).preferences, preferences);
  for (const value of ["{broken", "{}", JSON.stringify({ categorySlug: "chuot", attributes: { hasMic: true } })]) {
    assert.equal(smartSearchQuerySchema.safeParse({ q: "chuột", preferences: value }).success, false);
  }
});

test("onboarding search preserves exact budgets, audio connectivity and negative booleans without ML", async (t) => {
  t.mock.method(mlClient, "parseSearch", async () => { throw new Error("Explicit choices must not need ML"); });
  let where;
  replace(t, prisma.product, "findMany", (args) => { where = args.where; return Promise.resolve([]); });
  replace(t, prisma.product, "count", () => Promise.resolve(0));
  replace(t, prisma, "$transaction", async (queries) => Promise.all(queries));
  const result = await smartSearch("tai nghe theo lựa chọn", { preferences: {
    categorySlug: "tai-nghe", budgetMin: 500001, budgetMax: 1000000,
    attributes: { connectivity: "wireless_2.4g", hasMic: false, hasAnc: true },
  } });
  assert.deepEqual(where, {
    category: { slug: "tai-nghe" }, price: { gte: 500001, lte: 1000000 },
    headphone: { is: { connectivity: "wireless_2.4g", hasMic: false, hasAnc: true } }, isActive: true,
    stockQuantity: { gt: 0 },
  });
  assert.equal(result.source, "preferences");
  assert.equal(result.analysis.hardConstraints.has_mic, false);
});

test("onboarding mousepad size becomes a real product filter", async (t) => {
  let where;
  replace(t, prisma.product, "findMany", (args) => { where = args.where; return Promise.resolve([]); });
  replace(t, prisma.product, "count", () => Promise.resolve(0));
  replace(t, prisma, "$transaction", async (queries) => Promise.all(queries));
  await smartSearch("lót chuột cỡ XL", { preferences: { categorySlug: "lot-chuot", attributes: { size: "XL" } } });
  assert.deepEqual(where.mousepad, { is: { size: "XL" } });
});

test("onboarding preview requests eight available products ordered by rating and review count", async (t) => {
  let query;
  replace(t, prisma.product, "findMany", (args) => { query = args; return Promise.resolve([]); });
  replace(t, prisma.product, "count", () => Promise.resolve(0));
  replace(t, prisma, "$transaction", async (queries) => Promise.all(queries));
  await smartSearch("chuột", { limit: 8, preferences: { categorySlug: "chuot" } });
  assert.equal(query.take, 8);
  assert.deepEqual(query.where.stockQuantity, { gt: 0 });
  assert.deepEqual(query.orderBy.slice(0, 2), [{ rating: "desc" }, { ratingCount: "desc" }]);
});
const text = (contains) => ({ contains, mode: "insensitive" });

test("silent mouse under budget filters actual switch specifications without headphone ANC", () => {
  assert.deepEqual(buildSmartSearchWhere({ categories: ["chuot"], max_price: 1000000, silent: true }), {
    AND: [
      { category: { slug: { in: ["chuot"] } } },
      { price: { lte: 1000000 } },
      { OR: [
        { mouse: { is: { switchType: text("silent") } } },
        { keyboard: { is: { switch: text("silent") } } },
      ] },
    ],
  });
});

test("exact keyboard layout remains exact alongside hotswap and rapid trigger", () => {
  assert.deepEqual(buildSmartSearchWhere({ categories: ["ban_phim"], layout: "TKL", hotswap: true, rapid_trigger: true }), {
    AND: [
      { category: { slug: { in: ["ban-phim"] } } },
      { keyboard: { is: { hasHotswap: true } } },
      { keyboard: { is: { layout: "TKL" } } },
      { keyboard: { is: { hasRapidTrigger: true } } },
    ],
  });
});

test("tri-mode is restricted to tri_mode rather than every wireless product", () => {
  assert.deepEqual(buildSmartSearchWhere({ connectivity: ["wireless", "bluetooth", "multi"] }), {
    OR: [
      { mouse: { is: { connectivity: "tri_mode" } } },
      { keyboard: { is: { connectivity: "tri_mode" } } },
    ],
  });
});

test("earphone form and ANC apply directly to headphone details", () => {
  assert.deepEqual(buildSmartSearchWhere({ headphone_type: "in_ear", noise_cancelling: true }), {
    AND: [
      { headphone: { is: { hasAnc: true } } },
      { headphone: { is: { headphoneType: "in_ear" } } },
    ],
  });
});

test("unknown queries fall back to name/brand and blank queries match nothing", () => {
  assert.deepEqual(buildSmartSearchWhere({}, "  Custom Model  "), {
    OR: [{ name: text("Custom Model") }, { brand: { name: text("Custom Model") } }],
  });
  assert.deepEqual(buildSmartSearchWhere({}, "  "), { id: -1 });
});

test("search queries only product records with parsed attributes, pagination and active status", async (t) => {
  const stubs = [];
  const stub = (target, key, replacement) => {
    const original = target[key];
    target[key] = replacement;
    stubs.push(() => { target[key] = original; });
  };
  t.after(() => stubs.reverse().forEach((restore) => restore()));
  stub(mlClient, "parseSearch", async () => ({
    intent: "tim_kiem_san_pham", confidence: 0.99, is_search: true, should_query_db: true,
    hard_constraints: { categories: ["ban_phim"], layout: "TKL" },
  }));
  let capturedWhere;
  stub(prisma.product, "findMany", ({ where, skip, take }) => {
    capturedWhere = where;
    assert.equal(skip, 10);
    assert.equal(take, 10);
    return Promise.resolve([{ id: 1, stockQuantity: 2 }]);
  });
  stub(prisma.product, "count", ({ where }) => {
    assert.deepEqual(where, capturedWhere);
    return Promise.resolve(11);
  });
  stub(prisma, "$transaction", async (queries) => Promise.all(queries));
  const result = await smartSearch("bàn phím 87 phím", { page: 2, limit: 10 });
  assert.deepEqual(capturedWhere, {
    AND: [{ category: { slug: { in: ["ban-phim"] } } }, { keyboard: { is: { layout: "TKL" } } }],
    isActive: true,
  });
  assert.equal(result.items[0].isInStock, true);
  assert.equal(result.pagination.totalPages, 2);
  assert.equal("softTags" in result.analysis, false);
});


test("explicit negative booleans are constraints while null values are omitted", () => {
  assert.deepEqual(buildSmartSearchWhere({ silent: false }), {
    OR: [
      { mouse: { is: { switchType: { not: { contains: "silent" }, mode: "insensitive" } } } },
      { keyboard: { is: { switch: { not: { contains: "silent" }, mode: "insensitive" } } } },
    ],
  });
  assert.deepEqual(buildSmartSearchWhere({ has_mic: false, noise_cancelling: null }), {
    headphone: { is: { hasMic: false } },
  });
  assert.deepEqual(buildSmartSearchWhere({ hotswap: false, mac_support: false, rapid_trigger: false }), {
    AND: [
      { keyboard: { is: { hasHotswap: false } } },
      { keyboard: { is: { supportMacos: false } } },
      { keyboard: { is: { hasRapidTrigger: false } } },
    ],
  });
});

test("product name rejected by the intent model still finds matching products in catalog", async (t) => {
  replace(t, mlClient, "parseSearch", async () => ({
    intent: "ngoai_pham_vi", confidence: 0.98, is_search: false, should_query_db: false, hard_constraints: {},
  }));
  let capturedWhere;
  replace(t, prisma.product, "findMany", ({ where }) => {
    capturedWhere = where;
    return Promise.resolve([{ id: 7, name: "Logitech Pebble M350", stockQuantity: 5 }]);
  });
  replace(t, prisma.product, "count", () => Promise.resolve(1));
  replace(t, prisma, "$transaction", async (queries) => Promise.all(queries));

  const result = await smartSearch("Pebble M350");
  assert.equal(result.analysis.shouldQueryDb, true);
  assert.equal(result.items.length, 1);
  assert.equal(capturedWhere.isActive, true);
  assert.equal(capturedWhere.AND.length, 2);
});

test("brand-only ML parse narrows by product name tokens when catalog matches exist", async (t) => {
  replace(t, mlClient, "parseSearch", async () => ({
    intent: "tim_kiem_san_pham", confidence: 0.95, is_search: true, should_query_db: true,
    hard_constraints: { brands: ["Logitech"] },
  }));
  let capturedWhere;
  replace(t, prisma.product, "findMany", ({ where }) => {
    capturedWhere = where;
    return Promise.resolve([{ id: 7, name: "Logitech Pebble M350", stockQuantity: 5 }]);
  });
  replace(t, prisma.product, "count", () => Promise.resolve(1));
  replace(t, prisma, "$transaction", async (queries) => Promise.all(queries));

  const result = await smartSearch("logitech pebble m350");
  assert.equal(result.items.length, 1);
  assert.equal(capturedWhere.isActive, true);
  assert.equal(capturedWhere.AND.length, 2);
});
