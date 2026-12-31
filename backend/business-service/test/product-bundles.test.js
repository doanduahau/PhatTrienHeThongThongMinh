import assert from "node:assert/strict";
import { after, test } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import { mlClient } from "../src/clients/ml.client.js";
import { prisma } from "../src/clients/prisma.client.js";

after(async () => prisma.$disconnect());

const stubProduct = (t) => {
  const findUnique = prisma.product.findUnique;
  prisma.product.findUnique = async () => ({ id: 391 });
  t.after(() => { prisma.product.findUnique = findUnique; });
};

test("bundle endpoint reports fallback when ML is unavailable", async (t) => {
  stubProduct(t);
  t.mock.method(mlClient, "bundles", async () => null);

  const response = await request(app).get("/api/products/391/bundles");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data, { source: "fallback", model: null, items: [] });
});

test("bundle endpoint reports ML when the model has no matching rules", async (t) => {
  stubProduct(t);
  t.mock.method(mlClient, "bundles", async () => ({ model: "fp_growth", items: [] }));

  const response = await request(app).get("/api/products/391/bundles");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data, { source: "ml", model: "fp_growth", items: [] });
});
