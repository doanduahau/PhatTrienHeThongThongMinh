import * as productService from "../services/product.service.js";
import { sendSuccess, sendError, sendAppError } from "../utils/response.js";
import { validateInput } from "../validators/validate.js";
import {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
  productIdParamSchema,
} from "../validators/product.validator.js";

// Khách luôn bị chặn ở hàng đang bán; chỉ token admin mới được đổi visibility.
const QUERY_ACTIVE_FILTER = { all: "any", true: true, false: false };
const isAdmin = (req) => req.user?.role === "admin";

export const getAll = async (req, res) => {
  const validation = validateInput(productQuerySchema, req.query);
  if (!validation.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", validation.errors, 400);
  }

  try {
    const data = await productService.getAll({
      ...validation.data,
      isActive: isAdmin(req) ? (QUERY_ACTIVE_FILTER[validation.data.isActive] ?? "any") : true,
    });
    return sendSuccess(res, data, "Lấy danh sách sản phẩm thành công!");
  } catch (error) {
    return sendAppError(res, error, "Lấy danh sách sản phẩm thất bại!");
  }
};

export const getById = async (req, res) => {
  const params = validateInput(productIdParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  try {
    const data = await productService.getById(params.data.id, { includeInactive: isAdmin(req) });
    return sendSuccess(res, data, "Lấy chi tiết sản phẩm thành công!");
  } catch (error) {
    return sendAppError(res, error, "Lấy chi tiết sản phẩm thất bại!");
  }
};

export const create = async (req, res) => {
  const validation = validateInput(createProductSchema, req.body);
  if (!validation.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", validation.errors, 400);
  }

  try {
    const data = await productService.create(validation.data);
    return sendSuccess(res, data, "Thêm sản phẩm thành công!");
  } catch (error) {
    return sendAppError(res, error, "Thêm sản phẩm thất bại!");
  }
};

export const update = async (req, res) => {
  const params = validateInput(productIdParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  const validation = validateInput(updateProductSchema, req.body);
  if (!validation.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", validation.errors, 400);
  }

  try {
    const data = await productService.update(params.data.id, validation.data);
    return sendSuccess(res, data, "Cập nhật sản phẩm thành công!");
  } catch (error) {
    return sendAppError(res, error, "Cập nhật sản phẩm thất bại!");
  }
};

export const remove = async (req, res) => {
  const params = validateInput(productIdParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  try {
    await productService.remove(params.data.id);
    return sendSuccess(res, null, "Xoá sản phẩm thành công!");
  } catch (error) {
    return sendAppError(res, error, "Xoá sản phẩm thất bại!");
  }
};

export const recordView = async (req, res) => {
  const params = validateInput(productIdParamSchema, req.params);
  if (!params.success) {
    return sendError(res, "Dữ liệu không hợp lệ!", "400", params.errors, 400);
  }

  try {
    const data = await productService.recordView(req.user.id, params.data.id);
    return sendSuccess(res, data, "Đã ghi nhận lượt xem sản phẩm!");
  } catch (error) {
    return sendAppError(res, error, "Ghi nhận lượt xem sản phẩm thất bại!");
  }
};
