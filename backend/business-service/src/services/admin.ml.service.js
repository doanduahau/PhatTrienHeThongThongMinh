import { prisma } from "../clients/prisma.client.js";
import { mlClient } from "../clients/ml.client.js";
import { AppError, badRequest, notFound } from "../utils/AppError.js";
import * as tagService from "./tag.service.js";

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

const formatKeywordTag = (row) => ({
  id: String(row.id),
  keyword: row.keyword,
  tag_slug: row.tagSlug,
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

export const getCuration = async () => {
  const [mlRes, searchSamples, keywordTags] = await Promise.all([
    mlClient.curation().then(handleResponse).then((res) => res.json()),
    prisma.searchSample.findMany({ orderBy: { id: "desc" } }),
    prisma.keywordTag.findMany({ orderBy: { id: "desc" } }),
  ]);

  return {
    featured_rules: mlRes?.featured_rules ?? { min_rating: 4.2, min_sold_count: 3, overrides: {} },
    bundle_samples: mlRes?.bundle_samples ?? [],
    search_samples: searchSamples.map(formatSearchSample),
    keyword_tags: keywordTags.map(formatKeywordTag),
  };
};

export const updateFeaturedRules = async (body) =>
  (await handleResponse(await mlClient.updateFeaturedRules(body))).json();

export const addBundleSample = async (body) =>
  (await handleResponse(await mlClient.addBundleSample(body))).json();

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

export const addKeywordTag = async ({ keyword, tag_slug }) => {
  const trimmedKeyword = keyword.trim();
  const trimmedSlug = tag_slug.trim();
  const existing = await prisma.keywordTag.findUnique({
    where: { keyword_tagSlug: { keyword: trimmedKeyword, tagSlug: trimmedSlug } },
  });
  if (existing) {
    throw badRequest("Ánh xạ từ khóa sang tag này đã tồn tại!");
  }
  const created = await prisma.keywordTag.create({
    data: { keyword: trimmedKeyword, tagSlug: trimmedSlug },
  });
  return formatKeywordTag(created);
};

export const deleteKeywordTag = async (id) => {
  const numericId = parsePositiveIntId(id, "ánh xạ từ khóa");
  const existing = await prisma.keywordTag.findUnique({ where: { id: numericId }, select: { id: true } });
  if (!existing) throw notFound("Ánh xạ từ khóa không tồn tại!");
  await prisma.keywordTag.delete({ where: { id: numericId } });
  return { deleted: true, id: String(numericId) };
};

export const listTags = () => tagService.listTags();
export const createTag = (body) => tagService.createTag(body);
export const deleteTag = (id) => tagService.deleteTag(id);
export const setTagProducts = (id, productIds) => tagService.setTagProducts(id, productIds);
