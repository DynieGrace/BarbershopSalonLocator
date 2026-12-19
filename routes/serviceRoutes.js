import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { listServices, createService, updateService, deleteService } from "../controllers/serviceController.js";

const router = Router();
router.get("/services", listServices);
router.post("/services", requireAuth, requireRole("owner","admin"), createService);
router.put("/services/:id", requireAuth, requireRole("owner","admin"), updateService);
router.delete("/services/:id", requireAuth, requireRole("owner","admin"), deleteService);
export default router;
