import { Router } from "express";
import { register, login, logout, me, updateProfile, uploadProfileImage, deleteProfileImage } from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { handleProfileImageUpload } from "../middleware/uploadMiddleware.js";

const router = Router();
router.post("/auth/register", register);
router.post("/auth/login", login);
router.post("/auth/logout", requireAuth, logout);
router.get("/auth/me", me);
router.get("/users/me", requireAuth, me);
router.put("/users/me", requireAuth, updateProfile);
router.post("/users/me/avatar", requireAuth, handleProfileImageUpload, uploadProfileImage);
router.delete("/users/me/avatar", requireAuth, deleteProfileImage);
export default router;
