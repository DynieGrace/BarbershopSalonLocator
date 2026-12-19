import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { listBookmarks, addBookmark, removeBookmark, customerReviews } from "../controllers/customerController.js";

const router = Router();
router.get("/customer/bookmarks", requireAuth, requireRole("customer"), listBookmarks);
router.post("/shops/:id/bookmark", requireAuth, requireRole("customer"), addBookmark);
router.delete("/shops/:id/bookmark", requireAuth, requireRole("customer"), removeBookmark);
router.get("/customer/reviews", requireAuth, requireRole("customer"), customerReviews);
export default router;
