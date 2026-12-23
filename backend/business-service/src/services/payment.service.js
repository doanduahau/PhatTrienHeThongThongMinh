import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "../clients/prisma.client.js";
import { env } from "../config/env.js";
import { AppError, badRequest, forbidden, notFound } from "../utils/AppError.js";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "../utils/constants.js";

const MOMO_HOSTS = { sandbox: "test-payment.momo.vn", production: "payment.momo.vn" };
const MOMO_REQUEST_FIELDS = ["accessKey", "amount", "extraData", "ipnUrl", "orderId", "orderInfo", "partnerCode", "redirectUrl", "requestId", "requestType"];
const MOMO_IPN_FIELDS = ["accessKey", "amount", "extraData", "message", "orderId", "orderInfo", "orderType", "partnerCode", "payType", "requestId", "responseTime", "resultCode", "transId"];
const MOMO_RETRY_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

const momoHost = () => Object.hasOwn(MOMO_HOSTS, env.momoEnvironment) ? MOMO_HOSTS[env.momoEnvironment] : null;

function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

const isMomoConfigured = () => {
  const ipn = parseUrl(env.momoIpnUrl);
  const app = parseUrl(env.appUrl);
  return Boolean(momoHost() && env.momoPartnerCode && env.momoAccessKey && env.momoSecretKey &&
    ipn?.protocol === "https:" && !ipn.username && !ipn.password &&
    (app?.protocol === "https:" || (app?.protocol === "http:" && env.momoEnvironment === "sandbox")));
};

const isVietQrConfigured = () => Boolean(
  /^[a-z0-9]{2,20}$/i.test(env.vietQrBankId) && /^[a-z0-9]{1,19}$/i.test(env.bankAccount) &&
  /^[a-z0-9_]+$/i.test(env.vietQrTemplate) &&
  env.bankName.trim() && env.bankHolder.trim(),
);

const orderInfo = (order) => `Gear Shop ${order.code}`;

export const vietQrTransferContent = (code) => code.replaceAll("-", "").toUpperCase();

const signMomo = (data, fields) => createHmac("sha256", env.momoSecretKey)
  .update(fields.map(field => `${field}=${field === "accessKey" ? env.momoAccessKey : data[field]}`).join("&"))
  .digest("hex");

const momoUnavailable = () => new AppError("Chưa mở được trang thanh toán MoMo. Vui lòng thử lại từ đơn hàng.", { status: "502", httpStatus: 502 });

export const getPaymentInfo = () => {
  const hasBank = Boolean(env.bankName && env.bankAccount && env.bankHolder);
  return {
    methods: [
      PAYMENT_METHOD.COD,
      PAYMENT_METHOD.BANK_TRANSFER,
      ...(isMomoConfigured() ? [PAYMENT_METHOD.MOMO] : []),
      ...(isVietQrConfigured() ? [PAYMENT_METHOD.VIETQR] : []),
    ],
    bank: hasBank
      ? { name: env.bankName, account: env.bankAccount, holder: env.bankHolder }
      : null,
  };
};

export const validatePaymentAtCheckout = (method, amount) => {
  if (method === PAYMENT_METHOD.MOMO) {
    if (!isMomoConfigured()) throw badRequest("MoMo hiện chưa khả dụng.");
    if (!Number.isSafeInteger(amount) || amount < 1_000 || amount > 50_000_000) {
      throw badRequest("MoMo yêu cầu tổng tiền nguyên từ 1.000 đến 50.000.000 đồng.");
    }
  }
  if (method === PAYMENT_METHOD.VIETQR) {
    if (!isVietQrConfigured()) throw badRequest("VietQR hiện chưa khả dụng.");
    if (!Number.isSafeInteger(amount) || amount <= 0) throw badRequest("VietQR yêu cầu số tiền nguyên dương.");
  }
};

export const getVietQr = async (userId, orderId) => {
  const order = await getPayableOrder(userId, orderId, PAYMENT_METHOD.VIETQR);
  const amount = Number(order.totalAmount);
  validatePaymentAtCheckout(order.paymentMethod, amount);
  // Nội dung chuyển khoản dùng ký tự chữ/số và đối chiếu ngược về mã đơn duy nhất.
  const transferContent = vietQrTransferContent(order.code);
  const qr = new URL(`https://img.vietqr.io/image/${env.vietQrBankId}-${env.bankAccount}-${env.vietQrTemplate}.svg`);
  qr.search = new URLSearchParams({ amount: String(amount), addInfo: transferContent }).toString();
  return { qrUrl: qr.href, bankName: env.bankName, account: env.bankAccount, holder: env.bankHolder, amount, transferContent };
};

async function getPayableOrder(userId, orderId, method) {
  const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
  if (!order) throw notFound("Không tồn tại đơn hàng!");
  if (order.paymentMethod !== method || order.status === ORDER_STATUS.CANCELLED ||
      order.paymentStatus !== PAYMENT_STATUS.UNPAID) {
    throw badRequest("Đơn hàng hiện không thể thanh toán bằng phương thức này.");
  }
  return order;
}

export const startMomo = async (userId, orderId) => {
  const order = await getPayableOrder(userId, orderId, PAYMENT_METHOD.MOMO);
  const amount = Number(order.totalAmount);
  validatePaymentAtCheckout(order.paymentMethod, amount);
  if (!order.momoRequestId || Date.now() - order.createdAt.getTime() >= MOMO_RETRY_WINDOW_MS) {
    throw badRequest("Phiên MoMo của đơn đã hết thời hạn thử lại. Vui lòng liên hệ cửa hàng.");
  }

  const redirectUrl = new URL("/don-hang", env.appUrl);
  redirectUrl.searchParams.set("order", String(order.id));
  const data = {
    partnerCode: env.momoPartnerCode,
    requestId: order.momoRequestId,
    orderId: order.momoRequestId,
    amount,
    orderInfo: orderInfo(order),
    redirectUrl: redirectUrl.href,
    ipnUrl: env.momoIpnUrl,
    requestType: "captureWallet",
    extraData: "",
    autoCapture: true,
    lang: "vi",
  };
  const origin = `https://${momoHost()}`;
  let result;
  try {
    const response = await fetch(`${origin}/v2/gateway/api/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, signature: signMomo(data, MOMO_REQUEST_FIELDS) }),
      signal: AbortSignal.timeout(30_000),
      redirect: "error",
    });
    if (response.ok) result = await response.json();
  } catch {
    throw momoUnavailable();
  }
  const payUrl = typeof result?.payUrl === "string" ? parseUrl(result.payUrl) : null;
  if (result?.resultCode !== 0 || result.partnerCode !== data.partnerCode ||
      result.orderId !== data.orderId || result.requestId !== data.requestId || Number(result.amount) !== amount ||
      payUrl?.origin !== origin || payUrl.username || payUrl.password) {
    throw momoUnavailable();
  }
  // Tránh trả trang thanh toán nếu trạng thái đã thay đổi trong lúc gọi MoMo.
  await getPayableOrder(userId, orderId, PAYMENT_METHOD.MOMO);
  return { payUrl: payUrl.href };
};

export const acceptMomoNotification = async (data) => {
  if (!isMomoConfigured()) throw new AppError("MoMo hiện chưa khả dụng.", { status: "503", httpStatus: 503 });
  const signature = Buffer.from(data.signature, "hex");
  const expected = Buffer.from(signMomo(data, MOMO_IPN_FIELDS), "hex");
  if (!timingSafeEqual(signature, expected) || data.partnerCode !== env.momoPartnerCode) {
    throw forbidden("Chữ ký thông báo MoMo không hợp lệ.");
  }

  const order = await prisma.order.findUnique({ where: { momoRequestId: data.requestId } });
  if (!order || order.paymentMethod !== PAYMENT_METHOD.MOMO || data.orderId !== order.momoRequestId ||
      data.amount !== Number(order.totalAmount) || data.orderInfo !== orderInfo(order) || data.extraData !== "") {
    throw badRequest("Thông báo MoMo không khớp đơn hàng.");
  }
  if (data.resultCode !== 0) return;

  const paymentReference = String(data.transId);
  if (data.transId <= 0) throw badRequest("Mã giao dịch MoMo không hợp lệ.");
  const updated = await prisma.order.updateMany({
    where: { id: order.id, paymentStatus: PAYMENT_STATUS.UNPAID },
    data: { paymentStatus: PAYMENT_STATUS.PAID, paymentReference },
  });
  if (updated.count === 0) {
    const current = await prisma.order.findUnique({ where: { id: order.id } });
    if (current?.paymentStatus !== PAYMENT_STATUS.PAID || current.paymentReference !== paymentReference) {
      throw badRequest("Mã giao dịch MoMo khác với giao dịch đã ghi nhận.");
    }
  }
};
