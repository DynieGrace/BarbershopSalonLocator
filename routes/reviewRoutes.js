import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { listReviews, createReview, deleteReview } from "../controllers/reviewController.js";

const router = Router();
router.get("/reviews/shop/:shopId", listReviews);
router.post("/reviews", requireAuth, createReview);
router.delete("/reviews/:id", requireAuth, deleteReview);
export default router;
