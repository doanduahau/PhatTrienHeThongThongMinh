import { Router } from "express";
import * as adminMlController from "../controllers/admin.ml.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/status", adminMlController.getStatus);
router.post("/train", adminMlController.trainModels);
router.get("/train/status", adminMlController.getTrainStatus);

router.get("/auto-learn", adminMlController.getAutoLearn);
router.patch("/auto-learn", adminMlController.updateAutoLearn);

router.get("/curation", adminMlController.getCuration);
router.patch("/curation/featured-rules", adminMlController.updateFeaturedRules);
router.post("/curation/bundle-samples", adminMlController.addBundleSample);
router.delete("/curation/bundle-samples/:id", adminMlController.deleteBundleSample);
router.post("/curation/search-samples", adminMlController.addSearchSample);
router.delete("/curation/search-samples/:id", adminMlController.deleteSearchSample);
router.post("/curation/keyword-tags", adminMlController.addKeywordTag);
router.delete("/curation/keyword-tags/:id", adminMlController.deleteKeywordTag);

router.get("/tags", adminMlController.listTags);
router.post("/tags", adminMlController.createTag);
router.delete("/tags/:id", adminMlController.deleteTag);
router.put("/tags/:id/products", adminMlController.setTagProducts);

export default router;
