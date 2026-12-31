import { prisma } from "../clients/prisma.client.js";
import { env } from "../config/env.js";
import { sendMail } from "../utils/mailer.js";
import { ORDER_STATUS, PAYMENT_METHOD } from "../utils/constants.js";

const subjects = {
  placed: "Đã nhận đơn hàng",
  paid: "Thanh toán thành công",
  [ORDER_STATUS.CONFIRMED]: "Đơn hàng đã được xác nhận",
  [ORDER_STATUS.SHIPPING]: "Đơn hàng đang được giao",
  [ORDER_STATUS.DELIVERED]: "Đơn hàng đã giao",
  [ORDER_STATUS.CANCELLED]: "Đơn hàng đã hủy",
};

const vnd = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

// Order changes are already committed when email is dispatched.
export async function sendOrderEmail(order, event) {
  try {
    const user = await prisma.user.findUnique({ where: { id: order.userId }, select: { email: true } });
    if (!user?.email) return;
    const link = new URL("/don-hang", env.appUrl);
    link.searchParams.set("order", String(order.id));
    const subject = `${subjects[event]} · ${order.code}`;
    const cod = event === ORDER_STATUS.CONFIRMED && order.paymentMethod === PAYMENT_METHOD.COD;
    const cancelledAfterPayment = event === "paid" && order.status === ORDER_STATUS.CANCELLED;
    await sendMail({
      to: user.email,
      subject,
      text: [
        subject,
        `Tổng đơn hàng: ${vnd.format(Number(order.totalAmount))}`,
        ...(cod ? ["Bạn đã chọn thanh toán khi nhận hàng."] : []),
        ...(cancelledAfterPayment ? ["Đơn đã hủy. Vui lòng liên hệ cửa hàng để đối soát khoản thanh toán."] : []),
        `Theo dõi đơn hàng: ${link.href}`,
      ].join("\n\n"),
    });
  } catch (error) {
    console.error("[ORDER MAIL] Gửi thất bại", { orderId: order.id, event, code: error.code ?? error.name });
  }
}
