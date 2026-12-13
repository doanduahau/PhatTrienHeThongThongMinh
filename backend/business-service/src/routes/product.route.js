import { Router } from "express";
import * as productController from "../controllers/product.controller.js";
import * as recommendationController from "../controllers/recommendation.controller.js";
import * as ratingController from "../controllers/rating.controller.js";
import * as reviewController from "../controllers/review.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// Có token admin -> thấy cả sản phẩm đã ngưng bán (làm theo shipping.route.js)
const optionalAuthenticate = (req, res, next) =>
  req.headers.authorization ? authenticate(req, res, next) : next();

router.get("/", optionalAuthenticate, productController.getAll);
// Phải khai báo trước "/:id" để không bị hiểu là id = "search"
router.get("/search/smart", recommendationController.smartSearch);
router.get("/:id/similar", recommendationController.getSimilar);
router.get("/:id/bundles", recommendationController.getProductBundles);
router.post("/:id/view", authenticate, productController.recordView);
router.get("/:id/rating", ratingController.getSummary);
router.post("/:id/rating", authenticate, ratingController.rateProduct);
router.delete("/:id/rating", authenticate, ratingController.removeRating);
router.get("/:id/reviews", reviewController.getReviews);
router.get("/:id/reviews/mine", authenticate, reviewController.getMyReview);
router.post("/:id/reviews", authenticate, reviewController.createOrUpdate);
router.delete("/:id/reviews", authenticate, reviewController.removeReview);
router.delete("/:id/reviews/:reviewId", authenticate, requireAdmin, reviewController.removeReviewByAdmin);
router.get("/:id", optionalAuthenticate, productController.getById);
router.post("/", authenticate, requireAdmin, productController.create);
router.put("/:id", authenticate, requireAdmin, productController.update);
router.delete("/:id", authenticate, requireAdmin, productController.remove);

export default router;
