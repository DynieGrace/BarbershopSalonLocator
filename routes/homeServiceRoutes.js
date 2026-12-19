import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import {
  createHomeServiceRequest,
  customerHomeServiceRequests,
  ownerHomeServiceRequests,
  updateOwnerRequestStatus,
  cancelCustomerRequest
} from "../controllers/homeServiceController.js";

const router = Router();
router.post("/home-service-requests", requireAuth, requireRole("customer"), createHomeServiceRequest);
router.get("/customer/home-service-requests", requireAuth, requireRole("customer"), customerHomeServiceRequests);
router.patch("/customer/home-service-requests/:id/cancel", requireAuth, requireRole("customer"), cancelCustomerRequest);
router.get("/owner/home-service-requests", requireAuth, requireRole("owner"), ownerHomeServiceRequests);
router.patch("/owner/home-service-requests/:id/status", requireAuth, requireRole("owner"), updateOwnerRequestStatus);
export default router;
