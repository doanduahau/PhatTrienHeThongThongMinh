import { prisma } from "../clients/prisma.client.js";
import { AppError, badRequest, forbidden, notFound } from "../utils/AppError.js";
import { roundMoney, toNumber } from "../utils/money.js";
import { ALLOWED_TRANSITIONS, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, ROLES } from "../utils/constants.js";
import { endOfDayInAppTz, startOfDayInAppTz } from "../utils/date.js";
import { validatePaymentAtCheckout, paymentTransferContent } from "./payment.service.js";
import { sendOrderEmail } from "./order-email.service.js";

const isOnlinePayment = (method) => method === PAYMENT_METHOD.MOMO || method === PAYMENT_METHOD.VNPAY ||
  method === PAYMENT_METHOD.VIETQR || method === PAYMENT_METHOD.MOMO_TRANSFER;

const orderInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
          color: true,
          brand: { select: { id: true, name: true } },
        },
      },
    },
  },
  shippingMethod: true,
};

/** Đơn cho admin: kèm danh tính khách để hiển thị/đối soát trong trang quản trị. */
const adminOrderInclude = {
  ...orderInclude,
  user: { select: { id: true, username: true, email: true } },
};

/**
 * Checkout: kiểm tra giỏ + tồn kho + phí ship, tạo đơn và trừ kho
 * trong MỘT transaction. Mọi lỗi đều rollback toàn bộ.
 */
export const checkout = async (userId, { shippingMethodId, shippingAddress, shippingPhone, paymentMethod }) => {
  const order = await prisma.$transaction(async (tx) => {
    // Hai yêu cầu checkout cùng giỏ chỉ có một yêu cầu đọc được các dòng hàng.
    await tx.$queryRaw`SELECT id FROM carts WHERE user_id = ${userId} FOR UPDATE`;
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });

    if (!cart || cart.items.length === 0) {
      throw badRequest("Giỏ hàng đang trống, không thể đặt hàng!");
    }

    const shippingMethod = await tx.shippingMethod.findUnique({ where: { id: shippingMethodId } });
    if (!shippingMethod) throw notFound("Phương thức vận chuyển không tồn tại!");
    if (!shippingMethod.isActive) {
      throw badRequest("Phương thức vận chuyển đã ngừng hoạt động!");
    }

    // Ngăn đặt hàng đã ngưng bán (guest cart có thể giữ sản phẩm từ trước khi admin tắt)
    const inactiveItem = cart.items.find((item) => !item.product.isActive);
    if (inactiveItem) {
      throw badRequest(`Sản phẩm "${inactiveItem.product.name}" đã ngừng bán, vui lòng bỏ khỏi giỏ hàng!`);
    }

    let subtotal = 0;

    for (const item of cart.items) {
      // Cập nhật có điều kiện: chống bán âm kho khi 2 người đặt cùng lúc
      const updated = await tx.product.updateMany({
        where: { id: item.productId, stockQuantity: { gte: item.quantity } },
        data: { stockQuantity: { decrement: item.quantity } },
      });

      if (updated.count === 0) {
        const current = await tx.product.findUnique({ where: { id: item.productId } });
        throw new AppError(`Sản phẩm "${item.product.name}" không đủ hàng!`, {
          data: {
            productId: item.productId,
            requested: item.quantity,
            available: current?.stockQuantity ?? 0,
          },
        });
      }

      subtotal += toNumber(item.product.price) * item.quantity;
    }

    const totalAmount = roundMoney(subtotal + toNumber(shippingMethod.fee));
    const paymentDetails = await validatePaymentAtCheckout(paymentMethod, totalAmount, tx);

    const created = await tx.order.create({
      data: {
        userId,
        shippingMethodId,
        totalAmount,
        status: ORDER_STATUS.PENDING,
        paymentMethod,
        ...paymentDetails,
        shippingAddress,
        shippingPhone,
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.product.price, // snapshot giá tại thời điểm đặt
          })),
        },
      },
      include: orderInclude,
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    return created;
  });

  console.log(`[ORDER] tạo đơn ${order.code} (id #${order.id}) cho user #${userId}, tổng ${order.totalAmount}`);
  if (isOnlinePayment(order.paymentMethod)) void sendOrderEmail(order, "placed");
  return order;
};

export const getMyOrders = async (userId, { page, limit, status }) => {
  const where = { userId, ...(status ? { status } : {}) };

  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: orderInclude,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
};

export const getMyOrderById = async (userId, orderId) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: orderInclude,
  });
  if (!order) throw notFound("Không tồn tại đơn hàng!");
  return order;
};

const changeStatus = async ({ orderId, nextStatus, actor, ownerId = null }) => {
  const order = await prisma.$transaction(async (tx) => {
    // Đọc đơn bên trong transaction để mọi kiểm tra và ghi trạng thái dùng cùng một snapshot.
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });

    if (!order || (ownerId !== null && order.userId !== ownerId)) {
      throw notFound("Không tồn tại đơn hàng!");
    }

    if (actor.role !== ROLES.ADMIN && order.status !== ORDER_STATUS.PENDING) {
      throw forbidden("Bạn chỉ có thể huỷ đơn hàng đang chờ xác nhận!");
    }

    const allowed = ALLOWED_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(nextStatus)) {
      throw badRequest(`Không thể chuyển đơn từ "${order.status}" sang "${nextStatus}"!`, {
        currentStatus: order.status,
        allowedStatuses: allowed,
      });
    }

    if (isOnlinePayment(order.paymentMethod)) {
      if (nextStatus === ORDER_STATUS.CANCELLED && order.paymentStatus === PAYMENT_STATUS.PAID) {
        throw badRequest("Đơn đã thanh toán. Vui lòng xử lý hoàn tiền trước khi huỷ.");
      }
      if (nextStatus === ORDER_STATUS.SHIPPING && order.paymentStatus !== PAYMENT_STATUS.PAID) {
        throw badRequest("Vui lòng xác nhận đã nhận thanh toán trước khi giao hàng.");
      }
    }

    // Chỉ một request được "giành" quyền đổi trạng thái. Request thua sẽ thấy count = 0
    // sau khi PostgreSQL khoá dòng, nhờ đó không hoàn kho hai lần.
    const claimed = await tx.order.updateMany({
      where: { id: order.id, status: order.status, paymentStatus: order.paymentStatus },
      data: { status: nextStatus },
    });

    if (claimed.count === 0) {
      throw badRequest("Đơn hàng vừa được thay đổi bởi thao tác khác, vui lòng tải lại!", {
        orderId: order.id,
        currentStatus: order.status,
      });
    }

    if (nextStatus === ORDER_STATUS.CANCELLED) {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }
    }

    const updated = await tx.order.findUnique({ where: { id: order.id }, include: orderInclude });

    console.log(
      `[ORDER] #${order.id}: ${order.status} -> ${nextStatus} bởi ${actor.role} #${actor.id}`,
    );

    return updated;
  });
  void sendOrderEmail(order, nextStatus);
  return order;
};

/** Khách tự huỷ đơn của mình (chỉ khi pending) */
export const cancelMyOrder = async (userId, orderId) => {
  return changeStatus({
    orderId,
    nextStatus: ORDER_STATUS.CANCELLED,
    actor: { id: userId, role: ROLES.CUSTOMER },
    ownerId: userId,
  });
};

export const getAllOrders = async ({ page, limit, status, userId, search, from, to, paymentMethod, paymentStatus }) => {
  const where = {};
  if (status) where.status = status;
  if (userId) where.userId = userId;
  if (paymentMethod) where.paymentMethod = paymentMethod;
  if (paymentStatus) where.paymentStatus = paymentStatus;
  if (search) {
    const contains = { contains: search, mode: "insensitive" };
    // Tìm một chuỗi qua mọi danh tính đơn: mã DH, khách hàng, số điện thoại nhận hàng.
    where.OR = [
      { code: contains },
      { shippingPhone: contains },
      { user: { username: contains } },
      { user: { email: contains } },
    ];
  }
  if (from || to) {
    where.createdAt = {};
    // `from`/`to` là ngày theo APP_TIME_ZONE, không phải nửa đêm UTC.
    if (from) where.createdAt.gte = startOfDayInAppTz(from);
    if (to) where.createdAt.lte = endOfDayInAppTz(to);
  }

  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: adminOrderInclude,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
};

/** Chi tiết một đơn bất kỳ cho admin (không giới hạn theo chủ sở hữu). */
export const getOrderDetail = async (orderId) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: adminOrderInclude,
  });
  if (!order) throw notFound("Không tồn tại đơn hàng!");
  return order;
};

export const updateStatusByAdmin = async (orderId, nextStatus, actor) => {
  return changeStatus({ orderId, nextStatus, actor });
};

export const updatePaymentStatusByAdmin = async (orderId, { paymentStatus, reconciliation }) => {
  try {
    const { order, notify } = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) throw notFound("Không tồn tại đơn hàng!");
      if (order.paymentMethod === PAYMENT_METHOD.MOMO) {
        throw badRequest("Thanh toán MoMo được cập nhật từ thông báo của MoMo.");
      }
      if (order.paymentMethod === PAYMENT_METHOD.VNPAY) {
        throw badRequest("Thanh toán VNPAY được cập nhật từ thông báo của VNPAY.");
      }
      if (order.paymentMethod === PAYMENT_METHOD.MOMO_TRANSFER) {
        throw badRequest("Phương thức chuyển tiền MoMo cho đơn này đã ngừng hỗ trợ.");
      }
      const isTransfer = order.paymentMethod === PAYMENT_METHOD.VIETQR;
      if (order.status === ORDER_STATUS.CANCELLED && !isTransfer) {
        throw badRequest("Không thể cập nhật thanh toán cho đơn đã huỷ!");
      }
      if (isTransfer && (paymentStatus !== PAYMENT_STATUS.PAID || !reconciliation ||
          reconciliation.amount !== Number(order.totalAmount) ||
          reconciliation.transferContent !== paymentTransferContent(order.code))) {
        throw badRequest("Vui lòng đối chiếu đúng nội dung chuyển tiền, số tiền và mã giao dịch.");
      }
      if (isTransfer && order.paymentStatus === PAYMENT_STATUS.PAID) {
        if (order.paymentReference === reconciliation.reference) {
          return { order: await tx.order.findUnique({ where: { id: orderId }, include: adminOrderInclude }), notify: false };
        }
        throw badRequest("Đơn đã được đối soát bằng một giao dịch khác.");
      }

      const claimed = await tx.order.updateMany({
        where: { id: orderId, status: order.status, paymentStatus: order.paymentStatus },
        data: { paymentStatus, ...(isTransfer ? { paymentReference: reconciliation.reference } : {}) },
      });
      if (claimed.count === 0) {
        throw badRequest("Thanh toán vừa được cập nhật bởi thao tác khác, vui lòng tải lại!", {
          orderId,
        });
      }

      console.log(`[PAYMENT] #${orderId}: ${order.paymentStatus} -> ${paymentStatus}`);
      return {
        order: await tx.order.findUnique({ where: { id: orderId }, include: adminOrderInclude }),
        notify: paymentStatus === PAYMENT_STATUS.PAID && order.paymentStatus !== PAYMENT_STATUS.PAID,
      };
    });
    if (notify) void sendOrderEmail(order, "paid");
    return order;
  } catch (error) {
    if (error.code === "P2002") throw badRequest("Mã giao dịch đã được dùng cho một đơn khác.");
    throw error;
  }
};
