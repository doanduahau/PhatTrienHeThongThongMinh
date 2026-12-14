import { Router } from "express";
import * as categoryController from "../controllers/category.controller.js";
import * as categorySpecController from "../controllers/categorySpec.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", categoryController.getAll);
router.get("/slug/:slug/specs", categorySpecController.getByCategorySlug);
router.get("/:id/specs", categorySpecController.getByCategoryId);
router.get("/:id", categoryController.getById);
router.post("/", authenticate, requireAdmin, categoryController.create);
router.put("/:id", authenticate, requireAdmin, categoryController.update);
router.delete("/:id", authenticate, requireAdmin, categoryController.remove);

export default router;
