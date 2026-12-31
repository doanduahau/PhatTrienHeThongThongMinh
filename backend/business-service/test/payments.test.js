import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/clients/prisma.client.js";
import { validatePaymentAtCheckout } from "../src/services/payment.service.js";

after(async () => prisma.$disconnect());

const momoRequestId = "ea93edbe-4999-4e46-b6cc-7209d2a37585";
const order = {
  id: 12, userId: 1, code: "DH-0012", status: "pending", paymentStatus: "unpaid",
  totalAmount: 125000, createdAt: new Date(),
};

function mockConfig(t) {
  const initial = { ...env };
  Object.assign(env, {
    appUrl: "http://localhost:3000", momoEnvironment: "sandbox", momoPartnerCode: "MOMOTEST",
    momoAccessKey: "fixture-access", momoSecretKey: "fixture-secret", momoIpnUrl: "https://example.test/api/payment-info/momo/ipn",
    vnpayTmnCode: "", vnpayHashSecret: "",
    vietQrBankId: "970436", vietQrTemplate: "qr_only", bankName: "Ngân hàng thử nghiệm", bankAccount: "0123456789", bankHolder: "GEAR SHOP",
  });
  t.after(() => Object.assign(env, initial));
}

function stub(t, target, method, implementation) {
  const original = target[method];
  target[method] = t.mock.fn(implementation);
  t.after(() => { target[method] = original; });
}

function mockUsers(t) {
  stub(t, prisma.user, "findUnique", async ({ where }) => ({
    id: where.id, role: where.id === 3 ? "admin" : "customer", isLocked: false,
  }));
}

const bearer = (id) => `Bearer ${jwt.sign({ id }, env.jwtSecret)}`;

test("checkout advertises configured methods and rejects legacy bank transfers", async (t) => {
  mockConfig(t);
  mockUsers(t);
  let stored = {
    momoPhone: "0912345678", vietQrEnabled: true,
    vietQrRecipient: { bankId: "970436", bankName: "Vietcombank", account: "000111", holder: "GEAR SHOP", template: "qr_only" },
  };
  stub(t, prisma.paymentSettings, "findUnique", async () => stored);

  const enabled = await request(app).get("/api/payment-info").expect(200);
  assert.deepEqual(enabled.body.data, { methods: ["cod", "momo", "vietqr"] });

  stored = { ...stored, momoPhone: null, vietQrEnabled: false };
  env.momoIpnUrl = "";
  const disabled = await request(app).get("/api/payment-info").expect(200);
  assert.deepEqual(disabled.body.data, { methods: ["cod"] });

  await request(app).post("/api/orders")
    .set("Authorization", bearer(1))
    .send({ shippingMethodId: "VC-0001", shippingAddress: "Test street", shippingPhone: "0901234567", paymentMethod: "bank_transfer" })
    .expect(400);
  await request(app).post("/api/orders")
    .set("Authorization", bearer(1))
    .send({ shippingMethodId: "VC-0001", shippingAddress: "Test street", shippingPhone: "0901234567", paymentMethod: "momo_transfer" })
    .expect(400);
});

test("only admins can change checkout settings and the public API exposes methods only", async (t) => {
  mockConfig(t);
  mockUsers(t);
  let stored = null;
  stub(t, prisma.paymentSettings, "findUnique", async () => stored);
  stub(t, prisma.paymentSettings, "upsert", async ({ create, update }) => { stored = stored ? { ...stored, ...update } : create; });

  const path = "/api/admin/payment-settings";
  await request(app).get(path).set("Authorization", bearer(1)).expect(403);
  await request(app).put(path).set("Authorization", bearer(1)).expect(403);
  const input = {
    vietQrRecipient: { bankCode: "VCB", account: "000123456", holder: "GEAR SHOP" },
  };
  await request(app).put(path).set("Authorization", bearer(3))
    .send({ ...input, vietQrRecipient: { ...input.vietQrRecipient, account: "" } }).expect(400);
  await request(app).put(path).set("Authorization", bearer(3)).send(input).expect(200);
  const settings = await request(app).get(path).set("Authorization", bearer(3)).expect(200);
  assert.equal(settings.body.data.vietQrRecipient.account, input.vietQrRecipient.account);
  assert.equal(settings.body.data.momoPhone, undefined);
  assert.equal(stored.vietQrRecipient.bankId, "970436");
  assert.ok(settings.body.data.banks.some(({ code }) => code === "VCB"));
  assert.equal(settings.body.data.momoSecretKey, undefined);
  const methods = await request(app).get("/api/payment-info").expect(200);
  assert.deepEqual(methods.body.data, { methods: ["cod", "momo", "vietqr"] });
  await request(app).put(path).set("Authorization", bearer(3))
    .send({ vietQrRecipient: { bankCode: "", account: "", holder: "" } }).expect(200);
  const disabled = await request(app).get("/api/payment-info").expect(200);
  assert.deepEqual(disabled.body.data, { methods: ["cod", "momo"] });
});

test("checkout creates a MoMo gateway order with its own request ID", async (t) => {
  mockConfig(t);
  mockUsers(t);
  let created;
  let clearedCart = false;
  stub(t, prisma, "$transaction", async (callback) => callback({
    $queryRaw: async () => [],
    cart: { findUnique: async () => ({ id: 1, items: [
      { productId: 9, quantity: 1, product: { isActive: true, price: 95000 } },
    ] }) },
    shippingMethod: { findUnique: async () => ({ isActive: true, fee: 30000 }) },
    product: { updateMany: async () => ({ count: 1 }) },
    order: { create: async ({ data }) => {
      created = data;
      return { ...order, ...data };
    } },
    cartItem: { deleteMany: async () => { clearedCart = true; } },
  }));

  await request(app).post("/api/orders")
    .set("Authorization", bearer(1))
    .send({ shippingMethodId: "VC-0001", shippingAddress: "Test street", shippingPhone: "0901234567", paymentMethod: "momo" })
    .expect(200);
  assert.equal(created.paymentMethod, "momo");
  assert.match(created.momoRequestId, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i);
  assert.equal(created.totalAmount, order.totalAmount);
  assert.ok(clearedCart);
});

test("existing VietQR orders keep their recipient when checkout is disabled or changes accounts", async (t) => {
  mockConfig(t);
  mockUsers(t);
  const original = { bankId: "970436", bankName: "Fixture Bank", account: "000111", holder: "GEAR SHOP", template: "qr_only" };
  const stored = { momoEnabled: false, vietQrEnabled: true, vietQrRecipient: original };
  stub(t, prisma.paymentSettings, "findUnique", async () => stored);
  const paymentDetails = await validatePaymentAtCheckout("vietqr", order.totalAmount);
  stored.vietQrEnabled = false;
  stored.vietQrRecipient = { ...original, account: "000222" };
  stub(t, prisma.order, "findFirst", async () => ({ ...order, paymentMethod: "vietqr", ...paymentDetails }));

  await assert.rejects(validatePaymentAtCheckout("vietqr", order.totalAmount), /VietQR hiện chưa khả dụng/);
  const qr = await request(app).get("/api/orders/12/payment/vietqr").set("Authorization", bearer(1)).expect(200);
  assert.equal(qr.body.data.account, "000111");
});

test("historical MoMo transfer orders cannot be manually marked paid", async (t) => {
  mockUsers(t);
  const stored = { ...order, momoPhone: "0912345678", paymentMethod: "momo_transfer", paymentReference: null };
  stub(t, prisma, "$transaction", async (callback) => callback({
    order: {
      findUnique: async () => ({ ...stored }),
      updateMany: async ({ data }) => {
        Object.assign(stored, data);
        return { count: 1 };
      },
    },
  }));
  const endpoint = "/api/admin/orders/12/payment";
  const reconciliation = { transferContent: "DH0012", amount: 125000, reference: "MOMO123456" };
  await request(app).patch(endpoint).set("Authorization", bearer(1))
    .send({ paymentStatus: "paid", reconciliation }).expect(403);
  await request(app).patch(endpoint).set("Authorization", bearer(3))
    .send({ paymentStatus: "paid" }).expect(400);
  await request(app).patch(endpoint).set("Authorization", bearer(3))
    .send({ paymentStatus: "paid", reconciliation }).expect(400);
  assert.equal(stored.paymentStatus, "unpaid");
  assert.equal(stored.paymentReference, null);
});

test("VNPAY Sandbox advertises configured checkout and signs an owned order's payment URL", async (t) => {
  mockConfig(t);
  mockUsers(t);
  stub(t, prisma.paymentSettings, "findUnique", async () => null);
  stub(t, prisma.order, "findFirst", async ({ where }) => where.userId === 1 && where.id === order.id
    ? { ...order, paymentMethod: "vnpay" } : null);

  const path = "/api/orders/12/payment/vnpay";
  await request(app).post(path).set("Authorization", bearer(1)).expect(400);
  await assert.rejects(validatePaymentAtCheckout("vnpay", order.totalAmount), /chưa khả dụng/);
  Object.assign(env, { vnpayTmnCode: "GEARTEST", vnpayHashSecret: "fixture-vnpay" });
  const methods = await request(app).get("/api/payment-info").expect(200);
  assert.ok(methods.body.data.methods.includes("vnpay"));
  await assert.rejects(validatePaymentAtCheckout("vnpay", 12.5), /nguyên dương/);
  assert.deepEqual(await validatePaymentAtCheckout("vnpay", order.totalAmount), {});
  await request(app).post(path).set("Authorization", bearer(2)).expect(404);

  const response = await request(app).post(path).set("Authorization", bearer(1)).expect(200);
  const url = new URL(response.body.data.payUrl);
  const [query, hash] = url.search.slice(1).split("&vnp_SecureHash=");
  assert.equal(url.origin + url.pathname, "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html");
  assert.equal(hash, createHmac("sha512", env.vnpayHashSecret).update(query).digest("hex"));
  assert.match(query, /vnp_OrderInfo=Gear\+Shop\+DH-0012/);
  assert.equal(url.searchParams.get("vnp_Amount"), "12500000");
  assert.equal(url.searchParams.get("vnp_ReturnUrl"), "http://localhost:3000/don-hang?order=12");
  const retry = await request(app).post(path).set("Authorization", bearer(1)).expect(200);
  assert.equal(new URL(retry.body.data.payUrl).searchParams.get("vnp_TxnRef"), url.searchParams.get("vnp_TxnRef"));
});

test("VNPAY IPN checks the signature, order, amount and status before recording a receipt once", async (t) => {
  mockConfig(t);
  mockUsers(t);
  Object.assign(env, { vnpayTmnCode: "GEARTEST", vnpayHashSecret: "fixture-vnpay" });
  const stored = { ...order, paymentMethod: "vnpay", paymentReference: null };
  stub(t, prisma.order, "findUnique", async ({ where }) => where.id === order.id ? { ...stored } : null);
  stub(t, prisma.order, "updateMany", async ({ where, data }) => {
    if (stored.paymentStatus !== where.paymentStatus) return { count: 0 };
    Object.assign(stored, data);
    return { count: 1 };
  });
  stub(t, prisma, "$transaction", async (callback) => callback({
    order: { findUnique: async () => stored },
  }));
  await request(app).patch("/api/admin/orders/12/payment").set("Authorization", bearer(3))
    .send({ paymentStatus: "paid" }).expect(400);

  const data = {
    vnp_Amount: "12500000", vnp_OrderInfo: "Gear Shop DH-0012",
    vnp_ResponseCode: "00", vnp_TmnCode: "GEARTEST", vnp_TransactionNo: "12345678",
    vnp_TransactionStatus: "00", vnp_TxnRef: `GS12T${order.createdAt.getTime()}`,
  };
  const signed = (overrides = {}) => {
    const query = new URLSearchParams({ ...data, ...overrides });
    query.sort();
    query.set("vnp_SecureHash", createHmac("sha512", env.vnpayHashSecret).update(query.toString()).digest("hex"));
    return query.toString();
  };
  const notify = async (query) => {
    const response = await request(app).get(`/api/payment-info/vnpay/ipn?${query}`).expect(200);
    return response.body.RspCode;
  };
  assert.equal(await notify(signed().replace("vnp_Amount=12500000", "vnp_Amount=1")), "97");
  assert.equal(await notify(signed({ vnp_TmnCode: "BADMERCH" })), "97");
  assert.equal(await notify(signed({ vnp_TxnRef: "GS13T1234567890000" })), "01");
  assert.equal(await notify(signed({ vnp_Amount: "12500001" })), "04");
  assert.equal(await notify(signed({ vnp_TransactionStatus: "02" })), "00");
  assert.equal(await notify(signed({ vnp_ResponseCode: "24" })), "00");
  assert.equal(stored.paymentStatus, "unpaid");
  assert.equal(prisma.order.updateMany.mock.callCount(), 0);

  const responses = await Promise.all([notify(signed()), notify(signed())]);
  assert.deepEqual(responses.sort(), ["00", "02"]);
  assert.equal(stored.paymentStatus, "paid");
  assert.equal(stored.paymentReference, "12345678");
});

test("admin order list filters both the rows and the count by payment", async (t) => {
  mockUsers(t);
  const matches = { paymentMethod: "vietqr", paymentStatus: "unpaid" };
  stub(t, prisma, "$transaction", (queries) => Promise.all(queries));
  stub(t, prisma.order, "findMany", async ({ where }) => {
    assert.deepEqual(where, matches);
    return [];
  });
  stub(t, prisma.order, "count", async ({ where }) => {
    assert.deepEqual(where, matches);
    return 0;
  });

  const path = "/api/admin/orders?paymentMethod=vietqr&paymentStatus=unpaid";
  await request(app).get(path).set("Authorization", bearer(1)).expect(403);
  const response = await request(app).get(path).set("Authorization", bearer(3)).expect(200);
  assert.equal(response.body.data.pagination.total, 0);
});

test("MoMo opens an owned order using the stored amount and the same request ID on retry", async (t) => {
  mockConfig(t);
  mockUsers(t);
  stub(t, prisma.order, "findFirst", async ({ where }) => where.userId === 1 && where.id === 12
    ? { ...order, paymentMethod: "momo", momoRequestId } : null);

  const gateway = t.mock.method(globalThis, "fetch", async (address, options) => {
    assert.equal(address, "https://test-payment.momo.vn/v2/gateway/api/create");
    const payload = JSON.parse(options.body);
    assert.equal(payload.amount, 125000);
    assert.equal(payload.requestId, momoRequestId);
    assert.equal(payload.orderId, momoRequestId);
    assert.equal(payload.redirectUrl, "http://localhost:3000/don-hang?order=12");
    assert.equal(payload.signature, createHmac("sha256", "fixture-secret").update(
      `accessKey=fixture-access&amount=125000&extraData=&ipnUrl=https://example.test/api/payment-info/momo/ipn&orderId=${momoRequestId}&orderInfo=Gear Shop DH-0012&partnerCode=MOMOTEST&redirectUrl=http://localhost:3000/don-hang?order=12&requestId=${momoRequestId}&requestType=captureWallet`,
    ).digest("hex"));
    return Response.json({
      resultCode: 0, partnerCode: "MOMOTEST", requestId: momoRequestId, orderId: momoRequestId,
      amount: 125000, payUrl: "https://test-payment.momo.vn/v2/gateway/pay?t=fixture",
    });
  });

  const url = "/api/orders/12/payment/momo";
  await request(app).post(url).expect(401);
  await request(app).post(url).set("Authorization", bearer(2)).expect(404);
  for (let i = 0; i < 2; i++) {
    const result = await request(app).post(url).set("Authorization", bearer(1)).send({ amount: 1 }).expect(200);
    assert.equal(result.body.data.payUrl, "https://test-payment.momo.vn/v2/gateway/pay?t=fixture");
  }
  assert.equal(gateway.mock.callCount(), 2);
});

test("MoMo notification verifies the stored order and records one successful payment", async (t) => {
  mockConfig(t);
  const stored = { ...order, status: "cancelled", paymentMethod: "momo", momoRequestId, paymentReference: null };
  let writes = 0;
  stub(t, prisma.order, "findUnique", async ({ where }) => (
    where.momoRequestId === momoRequestId || where.id === order.id ? { ...stored } : null
  ));
  stub(t, prisma.order, "updateMany", async ({ where, data }) => {
    if (where.id !== stored.id || stored.paymentStatus !== where.paymentStatus) return { count: 0 };
    Object.assign(stored, data);
    writes++;
    return { count: 1 };
  });

  const signed = (overrides = {}) => {
    const payload = {
      amount: 125000, extraData: "", message: "Successful.", orderId: momoRequestId,
      orderInfo: "Gear Shop DH-0012", orderType: "momo_wallet", partnerCode: "MOMOTEST",
      payType: "qr", requestId: momoRequestId, responseTime: 1721720663942, resultCode: 0, transId: 4088878653,
      ...overrides,
    };
    const fields = Object.entries(payload).map(([key, value]) => `${key}=${value}`).join("&");
    return { ...payload, signature: createHmac("sha256", "fixture-secret")
      .update(`accessKey=fixture-access&${fields}`).digest("hex") };
  };
  const ipn = "/api/payment-info/momo/ipn";
  await request(app).post(ipn).send({}).expect(400);
  await request(app).post(ipn).send({ ...signed(), signature: "0".repeat(64) }).expect(403);
  await request(app).post(ipn).send(signed({ amount: 124999 })).expect(400);
  await request(app).post(ipn).send(signed({ orderId: "486f6ba5-e7a4-40bc-950b-d399f0c08988" })).expect(400);
  await request(app).post(ipn).send(signed({ resultCode: 1006 })).expect(204);
  assert.equal(stored.paymentStatus, "unpaid");
  await request(app).post(ipn).send(signed()).expect(204);
  await request(app).post(ipn).send(signed()).expect(204);
  await request(app).post(ipn).send(signed({ transId: 4088878654 })).expect(400);
  assert.equal(writes, 1);
  assert.equal(stored.paymentStatus, "paid");
  assert.equal(stored.paymentReference, "4088878653");
  assert.equal(stored.status, "cancelled");
});

test("VietQR is scoped to the buyer and reconciliation requires a matching transfer", async (t) => {
  mockConfig(t);
  mockUsers(t);
  const stored = { ...order, paymentMethod: "vietqr", paymentReference: null };
  stub(t, prisma.order, "findFirst", async ({ where }) => where.userId === 1 ? { ...stored } : null);
  stub(t, prisma, "$transaction", async (callback) => callback({
    order: {
      findUnique: async () => ({ ...stored }),
      updateMany: async ({ where, data }) => {
        assert.equal(where.paymentStatus, stored.paymentStatus);
        Object.assign(stored, data);
        return { count: 1 };
      },
    },
  }));

  const qrEndpoint = "/api/orders/12/payment/vietqr";
  await request(app).get(qrEndpoint).set("Authorization", bearer(2)).expect(404);
  const qr = await request(app).get(qrEndpoint).set("Authorization", bearer(1)).expect(200);
  const qrUrl = new URL(qr.body.data.qrUrl);
  assert.equal(qrUrl.origin, "https://img.vietqr.io");
  assert.equal(qrUrl.searchParams.get("amount"), "125000");
  assert.equal(qrUrl.searchParams.get("addInfo"), "DH0012");
  assert.equal(stored.paymentStatus, "unpaid");

  const adminEndpoint = "/api/admin/orders/12/payment";
  const reconcile = (reconciliation, userId = 3) => request(app).patch(adminEndpoint)
    .set("Authorization", bearer(userId)).send({ paymentStatus: "paid", reconciliation });
  const transfer = { transferContent: "DH0012", amount: 125000, reference: "FT123456" };
  await reconcile(transfer, 1).expect(403);
  await reconcile({ ...transfer, amount: 125001 }).expect(400);
  await reconcile({ ...transfer, transferContent: "DH0013" }).expect(400);
  await reconcile(transfer).expect(200);
  await reconcile(transfer).expect(200);
  await reconcile({ ...transfer, reference: "FT123457" }).expect(400);
  assert.equal(stored.paymentReference, "FT123456");
  await request(app).get(qrEndpoint).set("Authorization", bearer(1)).expect(400);
});
