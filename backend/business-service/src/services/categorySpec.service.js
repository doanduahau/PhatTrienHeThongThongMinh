import { prisma } from "../clients/prisma.client.js";
import { badRequest, notFound } from "../utils/AppError.js";
import { validateSelectOptions } from "../validators/categorySpec.validator.js";

const specOrderBy = [{ sortOrder: "asc" }, { id: "asc" }];

const assertCategoryExists = async (categoryId) => {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true, name: true, slug: true },
  });
  if (!category) throw notFound("Danh mục không tồn tại!");
  return category;
};

export const listAll = async ({ categoryId, slug } = {}) => {
  const where = {};
  if (categoryId) {
    where.categoryId = categoryId;
  } else if (slug) {
    where.category = { slug };
  }

  return prisma.categorySpec.findMany({
    where,
    orderBy: [{ categoryId: "asc" }, ...specOrderBy],
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });
};

export const listByCategoryId = async (categoryId) => {
  await assertCategoryExists(categoryId);
  return prisma.categorySpec.findMany({
    where: { categoryId },
    orderBy: specOrderBy,
  });
};

export const listByCategorySlug = async (slug) => {
  const category = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!category) throw notFound("Danh mục không tồn tại!");

  return prisma.categorySpec.findMany({
    where: { categoryId: category.id },
    orderBy: specOrderBy,
  });
};

export const create = async (categoryId, payload) => {
  await assertCategoryExists(categoryId);

  const duplicate = await prisma.categorySpec.findUnique({
    where: { categoryId_key: { categoryId, key: payload.key } },
    select: { id: true },
  });
  if (duplicate) {
    throw badRequest(`Mã thông số "${payload.key}" đã tồn tại trong danh mục này!`, {
      key: payload.key,
    });
  }

  return prisma.categorySpec.create({
    data: {
      categoryId,
      key: payload.key,
      label: payload.label,
      kind: payload.kind,
      required: Boolean(payload.required),
      options: payload.kind === "select" ? (payload.options ?? []) : null,
      defaultValue: payload.defaultValue !== undefined ? payload.defaultValue : null,
      sortOrder: payload.sortOrder ?? 0,
    },
  });
};

export const update = async (categoryId, specId, payload) => {
  await assertCategoryExists(categoryId);

  const existing = await prisma.categorySpec.findFirst({
    where: { id: specId, categoryId },
  });
  if (!existing) {
    throw notFound("Thông số danh mục không tồn tại!");
  }

  const nextKey = payload.key ?? existing.key;
  if (nextKey !== existing.key) {
    const duplicate = await prisma.categorySpec.findUnique({
      where: { categoryId_key: { categoryId, key: nextKey } },
      select: { id: true },
    });
    if (duplicate) {
      throw badRequest(`Mã thông số "${nextKey}" đã tồn tại trong danh mục này!`, {
        key: nextKey,
      });
    }
  }

  const nextKind = payload.kind ?? existing.kind;
  const nextOptions = payload.options !== undefined ? payload.options : existing.options;

  if (nextKind === "select") {
    const err = validateSelectOptions(nextOptions);
    if (err) throw badRequest(err, { options: err });
  }

  const data = {};
  if (payload.key !== undefined) data.key = payload.key;
  if (payload.label !== undefined) data.label = payload.label;
  if (payload.kind !== undefined) data.kind = payload.kind;
  if (payload.required !== undefined) data.required = payload.required;
  if (payload.sortOrder !== undefined) data.sortOrder = payload.sortOrder;
  if (payload.defaultValue !== undefined) data.defaultValue = payload.defaultValue;

  if (nextKind !== "select") {
    data.options = null;
  } else if (payload.options !== undefined) {
    data.options = payload.options;
  }

  return prisma.categorySpec.update({
    where: { id: specId },
    data,
  });
};

export const remove = async (categoryId, specId) => {
  await assertCategoryExists(categoryId);

  const existing = await prisma.categorySpec.findFirst({
    where: { id: specId, categoryId },
    select: { id: true },
  });
  if (!existing) {
    throw notFound("Thông số danh mục không tồn tại!");
  }

  return prisma.categorySpec.delete({
    where: { id: specId },
  });
};
