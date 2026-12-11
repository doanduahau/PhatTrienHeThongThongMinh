import assert from "node:assert/strict";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/clients/prisma.client.js";
import { mlClient } from "../src/clients/ml.client.js";
import { buildSmartSearchWhere } from "../src/services/smartSearch.service.js";
import { slugifyTag } from "../src/services/tag.service.js";
import {
  createBundleSampleBodySchema,
  createKeywordTagBodySchema,
  createSearchSampleBodySchema,
  createTagBodySchema,
  setTagProductsBodySchema,
  trainBodySchema,
  updateAutoLearnBodySchema,
  updateFeaturedRulesBodySchema,
} from "../src/validators/admin.ml.validator.js";
import { createProductSchema, updateProductSchema } from "../src/validators/product.validator.js";

after(async () => {
  await prisma.$disconnect();
});

const stub = (t, target, method, implementation) => {
  const original = target[method];
  const replacement = t.mock.fn(implementation);
  target[method] = replacement;
  t.after(() => {
    target[method] = original;
  });
  return replacement;
};

const jsonResp = (payload, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });

test("validators accept valid admin ML & tag payloads and reject malformed inputs", () => {
  assert.deepEqual(trainBodySchema.parse(undefined), {});
  assert.deepEqual(trainBodySchema.parse({ key: "bundles" }), { key: "bundles" });
  assert.equal(trainBodySchema.safeParse({ key: "invalid" }).success, false);

  assert.equal(updateAutoLearnBodySchema.safeParse({ enabled: true, interval_hours: 12 }).success, true);
  assert.equal(updateAutoLearnBodySchema.safeParse({ interval_hours: 0 }).success, false);
  assert.equal(updateAutoLearnBodySchema.safeParse({}).success, false);

  assert.equal(updateFeaturedRulesBodySchema.safeParse({ min_rating: 4.5, overrides: { "1": true } }).success, true);
  assert.equal(updateFeaturedRulesBodySchema.safeParse({ min_rating: 6 }).success, false);

  assert.equal(createBundleSampleBodySchema.safeParse({ main_product_id: 1, companion_product_ids: [2, 3] }).success, true);
  assert.equal(createBundleSampleBodySchema.safeParse({ main_product_id: 1, companion_product_ids: [] }).success, false);

  assert.equal(createSearchSampleBodySchema.safeParse({ text: "chuột gaming nhẹ", intent: "tim_kiem_san_pham" }).success, true);
  assert.equal(createSearchSampleBodySchema.safeParse({ text: "x", intent: "tim_kiem_san_pham" }).success, false);

  assert.equal(createKeywordTagBodySchema.safeParse({ keyword: "văn phòng", tag_slug: "van_phong" }).success, true);
  assert.equal(createTagBodySchema.safeParse({ name: "Chơi game FPS" }).success, true);
  assert.equal(setTagProductsBodySchema.safeParse({ productIds: [1, 2] }).success, true);

  assert.equal(slugifyTag("Chơi game FPS - Đỉnh cao!"), "choi_game_fps_dinh_cao");
  assert.equal(updateProductSchema.safeParse({ tagIds: [1, 2] }).success, true);
  assert.equal(
    createProductSchema.safeParse({
      categoryId: 1,
      brandId: 1,
      name: "Chuột Test",
      imageUrl: "https://example.com/a.png",
      tagIds: [1, 3],
    }).success,
    true,
  );
});

test("smartSearch matches custom DB Tag slugs in buildSmartSearchWhere", () => {
  const where = buildSmartSearchWhere(
    {},
    ["van_phong_yen_tinh"],
    "chuột văn phòng",
    new Set(["van_phong_yen_tinh"]),
  );
  assert.deepEqual(where, {
    productTags: { some: { tag: { slug: "van_phong_yen_tinh" } } },
  });
});

test("admin ML endpoints: removed routes return 404, status/auto-learn/curation/tags work", async (t) => {
  const adminToken = jwt.sign({ id: 99 }, env.jwtSecret, { expiresIn: "1h" });
  stub(t, prisma.user, "findUnique", async () => ({
    id: 99,
    role: "admin",
    isLocked: false,
  }));

  // Technical & settings routes must be removed (404)
  for (const [method, url] of [
    ["get", "/api/admin/ml/models"],
    ["post", "/api/admin/ml/reload"],
    ["get", "/api/admin/ml/datasets"],
    ["get", "/api/admin/ml/settings"],
    ["patch", "/api/admin/ml/settings"],
  ]) {
    const res = await request(app)[method](url).set("Authorization", `Bearer ${adminToken}`);
    assert.equal(res.status, 404, `${method.toUpperCase()} ${url} should be 404`);
  }

  stub(t, mlClient, "adminStatus", async () =>
    jsonResp({
      online: true,
      last_trained_at: "2026-12-11T16:00:00Z",
      auto_learn: { enabled: true, interval_hours: 12, last_checked_at: null, last_auto_trained_at: null },
      training: { running: false, current_key: null, started_at: null, finished_at: null, results: {} },
    }),
  );
  const statusRes = await request(app)
    .get("/api/admin/ml/status")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.data.online, true);
  assert.equal(statusRes.body.data.lastTrainedAt, "2026-12-11T16:00:00Z");
  assert.equal("serviceUrl" in statusRes.body.data, false);

  stub(t, mlClient, "updateAutoLearn", async (body) =>
    jsonResp({ enabled: body.enabled ?? true, interval_hours: body.interval_hours ?? 6, last_checked_at: null, last_auto_trained_at: null }),
  );
  const autoLearnRes = await request(app)
    .patch("/api/admin/ml/auto-learn")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ enabled: true, interval_hours: 6 });
  assert.equal(autoLearnRes.status, 200);
  assert.equal(autoLearnRes.body.data.interval_hours, 6);

  stub(t, mlClient, "curation", async () =>
    jsonResp({
      featured_rules: { min_rating: 4.2, min_sold_count: 3, overrides: {} },
      bundle_samples: [],
    }),
  );
  stub(t, prisma.searchSample, "findMany", async () => [
    { id: 1, text: "chuột gaming siêu nhẹ", intent: "tim_kiem_san_pham", createdAt: new Date("2026-12-11T16:00:00Z") },
  ]);
  stub(t, prisma.keywordTag, "findMany", async () => [
    { id: 2, keyword: "văn phòng", tagSlug: "van_phong_lam_viec", createdAt: new Date("2026-12-11T16:00:00Z") },
  ]);
  const curationRes = await request(app)
    .get("/api/admin/ml/curation")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(curationRes.status, 200);
  assert.equal(curationRes.body.data.featured_rules.min_rating, 4.2);
  assert.deepEqual(curationRes.body.data.search_samples, [
    { id: "1", text: "chuột gaming siêu nhẹ", intent: "tim_kiem_san_pham", created_at: "2026-12-11T16:00:00.000Z" },
  ]);
  assert.deepEqual(curationRes.body.data.keyword_tags, [
    { id: "2", keyword: "văn phòng", tag_slug: "van_phong_lam_viec" },
  ]);

  stub(t, prisma.searchSample, "findUnique", async () => null);
  stub(t, prisma.searchSample, "create", async ({ data }) => ({
    id: 10,
    ...data,
    createdAt: new Date("2026-12-11T16:00:00Z"),
  }));
  const addSampleRes = await request(app)
    .post("/api/admin/ml/curation/search-samples")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ text: "bàn phím cơ 75% không dây", intent: "tim_kiem_san_pham" });
  assert.equal(addSampleRes.status, 200);
  assert.equal(addSampleRes.body.data.id, "10");

  stub(t, prisma.keywordTag, "findUnique", async () => null);
  stub(t, prisma.keywordTag, "create", async ({ data }) => ({
    id: 20,
    ...data,
    createdAt: new Date("2026-12-11T16:00:00Z"),
  }));
  const addKwRes = await request(app)
    .post("/api/admin/ml/curation/keyword-tags")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ keyword: "im lặng", tag_slug: "van_phong_lam_viec" });
  assert.equal(addKwRes.status, 200);
  assert.deepEqual(addKwRes.body.data, { id: "20", keyword: "im lặng", tag_slug: "van_phong_lam_viec" });

  stub(t, prisma.tag, "findMany", async () => [
    { id: 1, name: "Văn phòng", slug: "van_phong", createdAt: new Date(), products: [{ productId: 10 }] },
  ]);
  const tagsRes = await request(app)
    .get("/api/admin/ml/tags")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(tagsRes.status, 200);
  assert.equal(tagsRes.body.data.items.length, 1);
  assert.deepEqual(tagsRes.body.data.items[0].productIds, [10]);
});
