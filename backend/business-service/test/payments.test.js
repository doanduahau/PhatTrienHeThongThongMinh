import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/clients/prisma.client.js";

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
