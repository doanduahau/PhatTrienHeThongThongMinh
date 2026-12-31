import * as categorySpecService from "../services/categorySpec.service.js";
import { sendSuccess, sendError, sendAppError } from "../utils/response.js";
import { validateInput } from "../validators/validate.js";
import {
  categorySlugParamSchema,
  categorySpecCategoryParamSchema,
  categorySpecItemParamSchema,
  categorySpecQuerySchema,
  createCategorySpecSchema,
  updateCategorySpecSchema,
} from "../validators/categorySpec.validator.js";

export const getAll = async (req, res) => {
  const query = validateInput(categorySpecQuerySchema, req.query);
  if (!query.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", query.errors, 400);
  }

  try {
    const data = await categorySpecService.listAll(query.data);
    return sendSuccess(res, data, "Lấy danh sách thông số danh mục thành công!");
  } catch (error) {
    return sendAppError(res, error, "Lấy danh sách thông số danh mục thất bại!");
  }
};

export const getByCategoryId = async (req, res) => {
  const params = validateInput(categorySpecCategoryParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  try {
    const data = await categorySpecService.listByCategoryId(params.data.id);
    return sendSuccess(res, data, "Lấy thông số danh mục thành công!");
  } catch (error) {
    return sendAppError(res, error, "Lấy thông số danh mục thất bại!");
  }
};

export const getByCategorySlug = async (req, res) => {
  const params = validateInput(categorySlugParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  try {
    const data = await categorySpecService.listByCategorySlug(params.data.slug);
    return sendSuccess(res, data, "Lấy thông số danh mục thành công!");
  } catch (error) {
    return sendAppError(res, error, "Lấy thông số danh mục thất bại!");
  }
};

export const create = async (req, res) => {
  const params = validateInput(categorySpecCategoryParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  const validation = validateInput(createCategorySpecSchema, req.body);
  if (!validation.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", validation.errors, 400);
  }

  try {
    const data = await categorySpecService.create(params.data.id, validation.data);
    return sendSuccess(res, data, "Thêm thông số danh mục thành công!");
  } catch (error) {
    return sendAppError(res, error, "Thêm thông số danh mục thất bại!");
  }
};

export const update = async (req, res) => {
  const params = validateInput(categorySpecItemParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  const validation = validateInput(updateCategorySpecSchema, req.body);
  if (!validation.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", validation.errors, 400);
  }

  try {
    const data = await categorySpecService.update(
      params.data.id,
      params.data.specId,
      validation.data,
    );
    return sendSuccess(res, data, "Cập nhật thông số danh mục thành công!");
  } catch (error) {
    return sendAppError(res, error, "Cập nhật thông số danh mục thất bại!");
  }
};

export const remove = async (req, res) => {
  const params = validateInput(categorySpecItemParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  try {
    await categorySpecService.remove(params.data.id, params.data.specId);
    return sendSuccess(res, null, "Xoá thông số danh mục thành công!");
  } catch (error) {
    return sendAppError(res, error, "Xoá thông số danh mục thất bại!");
  }
};
