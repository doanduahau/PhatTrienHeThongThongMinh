import { prisma } from "../clients/prisma.client.js";
import { mlClient } from "../clients/ml.client.js";
import { AppError, badRequest, notFound } from "../utils/AppError.js";

async function handleResponse(response) {
  if (!response || response.status === 401 || response.status === 403) {
    throw new AppError(
      "Không kết nối được dịch vụ gợi ý. Vui lòng kiểm tra dịch vụ và cấu hình kết nối.",
      { status: "503", httpStatus: 503 },
    );
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const message = typeof payload?.detail === "string"
      ? payload.detail
      : "Dịch vụ gợi ý không thể xử lý thao tác.";
    throw new AppError(message, { status: String(response.status), httpStatus: response.status });
  }
  return response;
}

const formatSearchSample = (row) => ({
  id: String(row.id),
  text: row.text,
  intent: row.intent,
  created_at: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
});

const parsePositiveIntId = (rawId, label) => {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) {
    throw badRequest(`Mã ${label} không hợp lệ.`);
  }
  return num;
};

export const getStatus = async () => {
  const response = await mlClient.adminStatus();
  if (!response || !response.ok) {
    return {
      online: false,
      lastTrainedAt: null,
      autoLearn: null,
      training: null,
    };
  }
  const payload = await response.json().catch(() => null);
  if (!payload) {
    return {
      online: false,
      lastTrainedAt: null,
      autoLearn: null,
      training: null,
    };
  }
  return {
    online: Boolean(payload.online ?? true),
    lastTrainedAt: payload.last_trained_at ?? null,
    autoLearn: payload.auto_learn ?? null,
    training: payload.training ?? null,
  };
};

export const trainModels = async ({ key } = {}) =>
  (await handleResponse(await mlClient.trainModels(key ?? undefined))).json();

export const getTrainStatus = async () =>
  (await handleResponse(await mlClient.trainStatus())).json();

export const getAutoLearn = async () =>
  (await handleResponse(await mlClient.autoLearn())).json();

export const updateAutoLearn = async (body) =>
  (await handleResponse(await mlClient.updateAutoLearn(body))).json();

export const getBundleGroups = async () => {
  const { groups } = await (await handleResponse(await mlClient.bundleGroups())).json();
  const ids = [...new Set(groups.flat().map(Number))].filter(Number.isSafeInteger);
  const products = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    select: { id: true, name: true, imageUrl: true },
  });
  const byId = new Map(products.map((product) => [String(product.id), product]));
  return groups.flatMap((group) => {
    const items = group.map((id) => byId.get(id));
    return items.every(Boolean) ? [items] : [];
  });
};

export const getCuration = async () => {
  const [mlRes, searchSamples] = await Promise.all([
    mlClient.curation().then(handleResponse).then((res) => res.json()),
    prisma.searchSample.findMany({ orderBy: { id: "desc" } }),
  ]);

  return {
    featured_rules: mlRes?.featured_rules ?? { min_rating: 4.2, min_sold_count: 3, overrides: {} },
    bundle_samples: mlRes?.bundle_samples ?? [],
    search_samples: searchSamples.map(formatSearchSample),
  };
};

export const updateFeaturedRules = async (body) =>
  (await handleResponse(await mlClient.updateFeaturedRules(body))).json();

export const addBundleSample = async (body) =>
  (await handleResponse(await mlClient.addBundleSample(body))).json();

export const updateBundleSample = async (id, body) =>
  (await handleResponse(await mlClient.updateBundleSample(id, body))).json();

export const deleteBundleSample = async (id) =>
  (await handleResponse(await mlClient.deleteBundleSample(id))).json();

export const addSearchSample = async ({ text, intent }) => {
  const trimmed = text.trim();
  const existing = await prisma.searchSample.findUnique({ where: { text: trimmed } });
  if (existing) {
    throw badRequest("Câu tìm kiếm mẫu này đã tồn tại!");
  }
  const created = await prisma.searchSample.create({
    data: { text: trimmed, intent },
  });
  return formatSearchSample(created);
};

export const deleteSearchSample = async (id) => {
  const numericId = parsePositiveIntId(id, "câu tìm kiếm mẫu");
  const existing = await prisma.searchSample.findUnique({ where: { id: numericId }, select: { id: true } });
  if (!existing) throw notFound("Câu tìm kiếm mẫu không tồn tại!");
  await prisma.searchSample.delete({ where: { id: numericId } });
  return { deleted: true, id: String(numericId) };
};
