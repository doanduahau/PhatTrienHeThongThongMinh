import * as service from "../services/admin.ml.service.js";
import { sendSuccess, sendError, sendAppError } from "../utils/response.js";
import {
  createBundleSampleBodySchema,
  createKeywordTagBodySchema,
  createSearchSampleBodySchema,
  createTagBodySchema,
  curationItemIdParamSchema,
  setTagProductsBodySchema,
  tagIdParamSchema,
  trainBodySchema,
  updateAutoLearnBodySchema,
  updateFeaturedRulesBodySchema,
} from "../validators/admin.ml.validator.js";
import { validateInput } from "../validators/validate.js";

function validate(res, schema, input) {
  const result = validateInput(schema, input);
  if (!result.success) {
    sendError(res, result.errors[0].message, "400", result.errors, 400);
    return null;
  }
  return result.data;
}

const respond = (action, fallbackMessage = "Không lấy được thông tin từ hệ thống gợi ý.") =>
  async (_req, res) => {
    try {
      return sendSuccess(res, await action());
    } catch (error) {
      return sendAppError(res, error, fallbackMessage);
    }
  };

export const getStatus = respond(service.getStatus, "Không lấy được trạng thái hệ thống gợi ý.");
export const getTrainStatus = respond(service.getTrainStatus, "Không lấy được tiến trình cập nhật gợi ý.");
export const getAutoLearn = respond(service.getAutoLearn, "Không lấy được cấu hình tự động học.");
export const getCuration = respond(service.getCuration, "Không lấy được dữ liệu tùy chỉnh gợi ý.");
export const listTags = respond(service.listTags, "Không lấy được danh sách tag sản phẩm.");

export const trainModels = async (req, res) => {
  const body = validate(res, trainBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.trainModels(body), "Đã bắt đầu cập nhật gợi ý!");
  } catch (error) {
    return sendAppError(res, error, "Không thể bắt đầu cập nhật gợi ý.");
  }
};

export const updateAutoLearn = async (req, res) => {
  const body = validate(res, updateAutoLearnBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.updateAutoLearn(body), "Cập nhật lịch tự động học thành công!");
  } catch (error) {
    return sendAppError(res, error, "Cập nhật lịch tự động học thất bại.");
  }
};

export const updateFeaturedRules = async (req, res) => {
  const body = validate(res, updateFeaturedRulesBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.updateFeaturedRules(body), "Cập nhật quy tắc sản phẩm nổi bật thành công!");
  } catch (error) {
    return sendAppError(res, error, "Cập nhật quy tắc sản phẩm nổi bật thất bại.");
  }
};

export const addBundleSample = async (req, res) => {
  const body = validate(res, createBundleSampleBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.addBundleSample(body), "Thêm nhóm mua kèm mẫu thành công!");
  } catch (error) {
    return sendAppError(res, error, "Thêm nhóm mua kèm mẫu thất bại.");
  }
};

export const deleteBundleSample = async (req, res) => {
  const params = validate(res, curationItemIdParamSchema, req.params);
  if (!params) return;
  try {
    return sendSuccess(res, await service.deleteBundleSample(params.id), "Xóa nhóm mua kèm mẫu thành công!");
  } catch (error) {
    return sendAppError(res, error, "Xóa nhóm mua kèm mẫu thất bại.");
  }
};

export const addSearchSample = async (req, res) => {
  const body = validate(res, createSearchSampleBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.addSearchSample(body), "Thêm câu tìm kiếm mẫu thành công!");
  } catch (error) {
    return sendAppError(res, error, "Thêm câu tìm kiếm mẫu thất bại.");
  }
};

export const deleteSearchSample = async (req, res) => {
  const params = validate(res, curationItemIdParamSchema, req.params);
  if (!params) return;
  try {
    return sendSuccess(res, await service.deleteSearchSample(params.id), "Xóa câu tìm kiếm mẫu thành công!");
  } catch (error) {
    return sendAppError(res, error, "Xóa câu tìm kiếm mẫu thất bại.");
  }
};

export const addKeywordTag = async (req, res) => {
  const body = validate(res, createKeywordTagBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.addKeywordTag(body), "Thêm ánh xạ từ khóa sang tag thành công!");
  } catch (error) {
    return sendAppError(res, error, "Thêm ánh xạ từ khóa sang tag thất bại.");
  }
};

export const deleteKeywordTag = async (req, res) => {
  const params = validate(res, curationItemIdParamSchema, req.params);
  if (!params) return;
  try {
    return sendSuccess(res, await service.deleteKeywordTag(params.id), "Xóa ánh xạ từ khóa thành công!");
  } catch (error) {
    return sendAppError(res, error, "Xóa ánh xạ từ khóa thất bại.");
  }
};

export const createTag = async (req, res) => {
  const body = validate(res, createTagBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.createTag(body), "Tạo tag sản phẩm thành công!");
  } catch (error) {
    return sendAppError(res, error, "Tạo tag sản phẩm thất bại.");
  }
};

export const deleteTag = async (req, res) => {
  const params = validate(res, tagIdParamSchema, req.params);
  if (!params) return;
  try {
    return sendSuccess(res, await service.deleteTag(params.id), "Xóa tag sản phẩm thành công!");
  } catch (error) {
    return sendAppError(res, error, "Xóa tag sản phẩm thất bại.");
  }
};

export const setTagProducts = async (req, res) => {
  const params = validate(res, tagIdParamSchema, req.params);
  if (!params) return;
  const body = validate(res, setTagProductsBodySchema, req.body);
  if (!body) return;
  try {
    return sendSuccess(res, await service.setTagProducts(params.id, body.productIds), "Cập nhật sản phẩm cho tag thành công!");
  } catch (error) {
    return sendAppError(res, error, "Cập nhật sản phẩm cho tag thất bại.");
  }
};
