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
router.get("/bundle-groups", adminMlController.getBundleGroups);
router.patch("/curation/featured-rules", adminMlController.updateFeaturedRules);
router.post("/curation/bundle-samples", adminMlController.addBundleSample);
router.put("/curation/bundle-samples/:id", adminMlController.updateBundleSample);
router.delete("/curation/bundle-samples/:id", adminMlController.deleteBundleSample);
router.post("/curation/search-samples", adminMlController.addSearchSample);
router.delete("/curation/search-samples/:id", adminMlController.deleteSearchSample);


export default router;
