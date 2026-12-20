import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { pendingShops, allShops, approveShop, rejectShop, adminStats, users, ownerShops, ownerReviews, adminActivity, categories, approveOwnerAccount, rejectOwnerAccount } from "../controllers/adminController.js";

const router = Router();
router.get("/owner/shops", requireAuth, requireRole("owner","admin"), ownerShops);
router.get("/owner/reviews", requireAuth, requireRole("owner","admin"), ownerReviews);
router.get("/admin/activity", requireAuth, requireRole("admin"), adminActivity);
router.get("/admin/shops/pending", requireAuth, requireRole("admin"), pendingShops);
router.get("/admin/shops", requireAuth, requireRole("admin"), allShops);
router.patch("/admin/shops/:id/approve", requireAuth, requireRole("admin"), approveShop);
router.patch("/admin/shops/:id/reject", requireAuth, requireRole("admin"), rejectShop);
router.get("/admin/stats", requireAuth, requireRole("admin"), adminStats);
router.get("/admin/users", requireAuth, requireRole("admin"), users);
router.patch("/admin/users/:id/approve", requireAuth, requireRole("admin"), approveOwnerAccount);
router.patch("/admin/users/:id/reject", requireAuth, requireRole("admin"), rejectOwnerAccount);
router.get("/categories", categories);
export default router;
