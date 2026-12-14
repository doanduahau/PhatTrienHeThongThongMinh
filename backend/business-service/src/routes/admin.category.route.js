import { Router } from "express";
import * as categorySpecController from "../controllers/categorySpec.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/:id/specs", categorySpecController.getByCategoryId);
router.post("/:id/specs", categorySpecController.create);
router.put("/:id/specs/:specId", categorySpecController.update);
router.delete("/:id/specs/:specId", categorySpecController.remove);

export default router;
