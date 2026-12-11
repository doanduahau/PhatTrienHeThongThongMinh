import { prisma } from "../clients/prisma.client.js";
import { badRequest, notFound } from "../utils/AppError.js";

/** Chuyển tên tag tiếng Việt sang slug dạng snake_case (khớp soft_tags của ML). */
export function slugifyTag(input) {
  return String(input ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 100);
}

const formatTag = (tag) => {
  const productIds = (tag.products ?? []).map((row) => row.productId);
  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    createdAt: tag.createdAt,
    productCount: productIds.length,
    productIds,
  };
};

export async function listTags() {
  const tags = await prisma.tag.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: {
      products: {
        select: { productId: true },
        orderBy: { productId: "asc" },
      },
    },
  });
  return { items: tags.map(formatTag) };
}

export async function createTag({ name, slug }) {
  const trimmedName = name.trim();
  const normalizedSlug = slug ? slugifyTag(slug) : slugifyTag(trimmedName);
  if (!normalizedSlug) {
    throw badRequest("Tên tag không hợp lệ, vui lòng nhập ít nhất một chữ cái hoặc số.");
  }

  const existing = await prisma.tag.findUnique({ where: { slug: normalizedSlug } });
  if (existing) {
    throw badRequest(`Tag với mã "${normalizedSlug}" đã tồn tại!`);
  }

  const created = await prisma.tag.create({
    data: { name: trimmedName, slug: normalizedSlug },
    include: { products: { select: { productId: true } } },
  });
  return formatTag(created);
}

export async function deleteTag(id) {
  const existing = await prisma.tag.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound("Tag không tồn tại!");

  await prisma.tag.delete({ where: { id } });
  return { id };
}

export async function setTagProducts(tagId, productIds = []) {
  const tag = await prisma.tag.findUnique({ where: { id: tagId } });
  if (!tag) throw notFound("Tag không tồn tại!");

  const uniqueIds = [...new Set(productIds)];
  if (uniqueIds.length > 0) {
    const found = await prisma.product.findMany({
      where: { id: { in: uniqueIds } },
      select: { id: true },
    });
    if (found.length !== uniqueIds.length) {
      throw badRequest("Một hoặc nhiều sản phẩm không tồn tại!");
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.productTag.deleteMany({ where: { tagId } });
    if (uniqueIds.length > 0) {
      await tx.productTag.createMany({
        data: uniqueIds.map((productId) => ({ tagId, productId })),
        skipDuplicates: true,
      });
    }
  });

  const updated = await prisma.tag.findUnique({
    where: { id: tagId },
    include: {
      products: {
        select: { productId: true },
        orderBy: { productId: "asc" },
      },
    },
  });
  return formatTag(updated);
}
