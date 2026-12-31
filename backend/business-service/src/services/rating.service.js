import { prisma } from "../clients/prisma.client.js";
import { badRequest, notFound } from "../utils/AppError.js";
import { ORDER_STATUS } from "../utils/constants.js";
import { roundMoney } from "../utils/money.js";

// Khóa dòng product để hai lượt vote đồng thời không ghi đè trung bình cũ (READ COMMITTED).
export const lockProduct = async (tx, productId) => {
  const rows = await tx.$queryRaw`SELECT id FROM products WHERE id = ${productId} FOR UPDATE`;
  if (rows.length === 0) throw notFound("Không tồn tại sản phẩm!");
};

const recalc = async (tx, productId) => {
  const agg = await tx.rating.aggregate({
    where: { productId },
    _avg: { score: true },
    _count: true,
  });
  const ratingCount = agg._count;
  const rating = ratingCount === 0 ? 0 : roundMoney(agg._avg.score);
  await tx.product.update({ where: { id: productId }, data: { rating, ratingCount } });
  return { rating, ratingCount };
};

/** Dùng chung cho chấm sao trực tiếp và review của người mua (đã ở trong transaction). */
export const applyVoteInTx = async (tx, userId, productId, score) => {
  await lockProduct(tx, productId);
  await tx.rating.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId, score },
    update: { score },
  });
  return recalc(tx, productId);
};

export const rateProduct = async (userId, productId, score) => {
  return prisma.$transaction(async (tx) => {
    const purchased = await tx.orderItem.findFirst({
      where: { productId, order: { userId, status: ORDER_STATUS.DELIVERED } },
      select: { id: true },
    });
    if (!purchased) {
      throw badRequest("Bạn chỉ có thể đánh giá sau khi đơn hàng chứa sản phẩm này đã giao thành công!");
    }
    const summary = await applyVoteInTx(tx, userId, productId, score);
    return { ...summary, myScore: score };
  });
};

const buildSeededDistribution = (rating, ratingCount) => {
  const clamped = Math.min(5, Math.max(1, Number(rating) || 5));
  const low = Math.floor(clamped);
  const high = Math.min(5, Math.ceil(clamped));
  const highCount = low === high ? ratingCount : Math.round((clamped - low) * ratingCount);
  const lowCount = ratingCount - highCount;

  return [5, 4, 3, 2, 1].map((score) => {
    if (low === high) return { score, count: score === low ? ratingCount : 0 };
    if (score === high) return { score, count: highCount };
    if (score === low) return { score, count: lowCount };
    return { score, count: 0 };
  });
};

export const getSummary = async (productId) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, rating: true, ratingCount: true },
  });
  if (!product) throw notFound("Không tồn tại sản phẩm!");
  const groups = await prisma.rating.groupBy({ by: ["score"], where: { productId }, _count: true });
  const distribution = [5, 4, 3, 2, 1].map((score) => ({
    score, count: groups.find((group) => group.score === score)?._count ?? 0,
  }));
  const ratingCount = distribution.reduce((sum, row) => sum + row.count, 0);
  if (ratingCount === 0 && product.ratingCount > 0) {
    return {
      rating: Number(product.rating) || 0,
      ratingCount: product.ratingCount,
      distribution: buildSeededDistribution(product.rating, product.ratingCount),
    };
  }
  const totalScore = distribution.reduce((sum, row) => sum + row.score * row.count, 0);
  return { rating: ratingCount ? roundMoney(totalScore / ratingCount) : 0, ratingCount, distribution };
};

export const removeRating = async (userId, productId) => {
  return prisma.$transaction(async (tx) => {
    await lockProduct(tx, productId);
    const vote = await tx.rating.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    if (!vote) throw notFound("Bạn chưa đánh giá sản phẩm này!");
    await tx.rating.delete({ where: { id: vote.id } });
    const summary = await recalc(tx, productId);
    return { ...summary, myScore: null };
  });
};
