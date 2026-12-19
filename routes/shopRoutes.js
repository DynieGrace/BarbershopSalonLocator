import { Router } from "express";
import {
  listShops, getShop, createShop, updateShop, updateShopAvailability, deleteShop,
  uploadShopImages, replaceShopImage, deleteShopImage
} from "../controllers/shopController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { requireShopOwnership } from "../middleware/ownershipMiddleware.js";
import { handleShopImagesUpload, handleShopImageReplace } from "../middleware/uploadMiddleware.js";

const router = Router();
router.get("/shops", listShops);
router.get("/shops/:id", getShop);
router.post("/shops", requireAuth, requireRole("owner","admin"), createShop);
router.put("/shops/:id", requireAuth, requireRole("owner","admin"), requireShopOwnership, updateShop);
router.patch("/shops/:id/availability", requireAuth, requireRole("owner","admin"), requireShopOwnership, updateShopAvailability);
router.delete("/shops/:id", requireAuth, requireRole("owner","admin"), requireShopOwnership, deleteShop);
router.post("/shops/:id/images", requireAuth, requireRole("owner","admin"), requireShopOwnership, handleShopImagesUpload, uploadShopImages);
router.put("/shops/:id/images/:imageId", requireAuth, requireRole("owner","admin"), requireShopOwnership, handleShopImageReplace, replaceShopImage);
router.delete("/shops/:id/images/:imageId", requireAuth, requireRole("owner","admin"), requireShopOwnership, deleteShopImage);
export default router;
