import assert from "node:assert/strict";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/clients/prisma.client.js";
import { parseDetailWithSpecs } from "../src/utils/productDetail.js";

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

const makeToken = (role = "admin", id = 1) =>
  jwt.sign({ id, role }, env.jwtSecret, { expiresIn: "1h" });

test("public endpoints return category specs by id, slug, and query", async (t) => {
  const sampleSpecs = [
    {
      id: 1,
      categoryId: 1,
      key: "connectivity",
      label: "Kết nối",
      kind: "select",
      required: true,
      options: [{ value: "wireless", label: "Không dây" }],
      defaultValue: null,
      sortOrder: 0,
    },
  ];

  stub(t, prisma.category, "findUnique", async ({ where }) => {
    if (where.id === 1 || where.slug === "chuot") {
      return { id: 1, name: "Chuột", slug: "chuot" };
    }
    return null;
  });
  stub(t, prisma.categorySpec, "findMany", async () => sampleSpecs);

  const byId = await request(app).get("/api/categories/1/specs");
  assert.equal(byId.status, 200);
  assert.equal(byId.body.data.length, 1);
  assert.equal(byId.body.data[0].key, "connectivity");

  const bySlug = await request(app).get("/api/categories/slug/chuot/specs");
  assert.equal(bySlug.status, 200);
  assert.equal(bySlug.body.data.length, 1);

  const all = await request(app).get("/api/category-specs?categoryId=1");
  assert.equal(all.status, 200);
  assert.equal(all.body.data.length, 1);

  const missing = await request(app).get("/api/categories/999/specs");
  assert.equal(missing.status, 404);
});

test("admin category spec CRUD enforces auth and validates payloads", async (t) => {
  const unauth = await request(app).post("/api/admin/categories/1/specs").send({});
  assert.equal(unauth.status, 401);

  stub(t, prisma.user, "findUnique", async ({ where }) => ({
    id: where.id,
    role: where.id === 2 ? "customer" : "admin",
    isLocked: false,
  }));

  const customerRes = await request(app)
    .post("/api/admin/categories/1/specs")
    .set("Authorization", `Bearer ${makeToken("customer", 2)}`)
    .send({ key: "dpi", label: "DPI tối đa", kind: "number" });
  assert.equal(customerRes.status, 403);

  const adminToken = makeToken("admin", 1);

  stub(t, prisma.category, "findUnique", async ({ where }) =>
    where.id === 1 ? { id: 1, name: "Chuột", slug: "chuot" } : null,
  );

  // Select without options must fail
  const badSelect = await request(app)
    .post("/api/admin/categories/1/specs")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ key: "grip", label: "Kiểu cầm", kind: "select", options: [] });
  assert.equal(badSelect.status, 400);

  // Duplicate key must fail
  stub(t, prisma.categorySpec, "findUnique", async () => ({ id: 10 }));
  const dupRes = await request(app)
    .post("/api/admin/categories/1/specs")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ key: "connectivity", label: "Kết nối", kind: "text" });
  assert.equal(dupRes.status, 400);

  // Create succeeds
  stub(t, prisma.categorySpec, "findUnique", async () => null);
  stub(t, prisma.categorySpec, "create", async ({ data }) => ({ id: 99, ...data }));
  const created = await request(app)
    .post("/api/admin/categories/1/specs")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      key: "dpiMax",
      label: "DPI tối đa",
      kind: "number",
      required: false,
      sortOrder: 6,
    });
  assert.equal(created.status, 200);
  assert.equal(created.body.data.id, 99);
  assert.equal(created.body.data.key, "dpiMax");

  // Update succeeds
  stub(t, prisma.categorySpec, "findFirst", async () => ({
    id: 99,
    categoryId: 1,
    key: "dpiMax",
    label: "DPI tối đa",
    kind: "number",
    required: false,
    options: null,
    defaultValue: null,
    sortOrder: 6,
  }));
  stub(t, prisma.categorySpec, "update", async ({ data }) => ({
    id: 99,
    categoryId: 1,
    key: "dpiMax",
    ...data,
  }));
  const updated = await request(app)
    .put("/api/admin/categories/1/specs/99")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ label: "DPI Max", required: true });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.label, "DPI Max");
  assert.equal(updated.body.data.required, true);

  // Delete succeeds
  stub(t, prisma.categorySpec, "delete", async () => ({ id: 99 }));
  const deleted = await request(app)
    .delete("/api/admin/categories/1/specs/99")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(deleted.status, 200);
});

test("parseDetailWithSpecs validates dynamic specs and separates legacy vs custom fields", () => {
  const mouseSpecs = [
    {
      key: "connectivity",
      label: "Kết nối",
      kind: "select",
      required: true,
      options: [
        { value: "wired", label: "Có dây" },
        { value: "wireless", label: "Không dây" },
      ],
    },
    {
      key: "handOrientation",
      label: "Form dáng",
      kind: "select",
      required: true,
      options: [{ value: "symmetrical", label: "Đối xứng" }],
    },
    { key: "weightG", label: "Trọng lượng (g)", kind: "number", required: true },
    { key: "dpiMax", label: "DPI tối đa", kind: "number", required: false },
    { key: "hasRgb", label: "Đèn RGB", kind: "boolean", required: false },
  ];

  const parsed = parseDetailWithSpecs(
    "chuot",
    {
      id: 5,
      productId: 10,
      createdAt: "2026-01-01T00:00:00.000Z",
      connectivity: "wireless",
      handOrientation: "symmetrical",
      weightG: "58",
      dpiMax: 26000,
      hasRgb: true,
    },
    mouseSpecs,
  );

  assert.equal(parsed.model, "mouse");
  assert.deepEqual(parsed.tableData, {
    connectivity: "wireless",
    handOrientation: "symmetrical",
    weightG: 58,
  });
  assert.deepEqual(parsed.customData, {
    dpiMax: 26000,
    hasRgb: true,
  });

  // Invalid select option fails
  assert.throws(
    () =>
      parseDetailWithSpecs(
        "chuot",
        { connectivity: "invalid", handOrientation: "symmetrical", weightG: 60 },
        mouseSpecs,
      ),
    (err) => err.httpStatus === 400 && Boolean(err.data?.connectivity),
  );

  // New category without legacy table stores everything in customData
  const webcamSpecs = [
    {
      key: "resolution",
      label: "Độ phân giải",
      kind: "select",
      required: true,
      options: [{ value: "4K", label: "4K" }],
    },
    { key: "fps", label: "FPS", kind: "number", required: false },
  ];
  const webcamParsed = parseDetailWithSpecs(
    "webcam",
    { resolution: "4K", fps: "60" },
    webcamSpecs,
  );
  assert.equal(webcamParsed.model, null);
  assert.equal(webcamParsed.tableData, null);
  assert.deepEqual(webcamParsed.customData, { resolution: "4K", fps: 60 });

  // Category with 0 specs allows omitted detail
  const emptyParsed = parseDetailWithSpecs("phu-kien", undefined, []);
  assert.equal(emptyParsed.tableData, null);
  assert.equal(emptyParsed.customData, null);

  // Select-based boolean specs ("true"/"false" strings or booleans) coerce to real boolean for legacy tables
  const kbSpecs = [
    {
      key: "connectivity",
      label: "Kết nối",
      kind: "select",
      required: true,
      options: [{ value: "wired", label: "Có dây" }],
    },
    {
      key: "layout",
      label: "Layout",
      kind: "select",
      required: true,
      options: [{ value: "75%", label: "75%" }],
    },
    {
      key: "hasRapidTrigger",
      label: "Rapid Trigger",
      kind: "select",
      required: false,
      options: [
        { value: "true", label: "Có" },
        { value: "false", label: "Không" },
      ],
    },
    {
      key: "hasHotswap",
      label: "Hotswap",
      kind: "select",
      required: false,
      options: [
        { value: "true", label: "Có" },
        { value: "false", label: "Không" },
      ],
    },
  ];
  const kbParsed = parseDetailWithSpecs(
    "ban-phim",
    {
      connectivity: "wired",
      layout: "75%",
      hasRapidTrigger: "true",
      hasHotswap: false,
    },
    kbSpecs,
  );
  assert.equal(kbParsed.model, "keyboard");
  assert.deepEqual(kbParsed.tableData, {
    connectivity: "wired",
    layout: "75%",
    hasRapidTrigger: true,
    hasHotswap: false,
  });

  // Soundcard without headphoneType spec defaults headphoneType="soundcard" for headphones table
  const soundcardSpecs = [
    {
      key: "connectivity",
      label: "Kết nối",
      kind: "select",
      required: true,
      options: [{ value: "wired_3.5mm", label: "Có dây 3.5mm" }],
    },
  ];
  const soundcardParsed = parseDetailWithSpecs(
    "soundcard",
    { connectivity: "wired_3.5mm" },
    soundcardSpecs,
  );
  assert.equal(soundcardParsed.model, "headphone");
  assert.deepEqual(soundcardParsed.tableData, {
    connectivity: "wired_3.5mm",
    headphoneType: "soundcard",
  });
});
