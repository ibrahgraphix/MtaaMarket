// src/routes/seller.ts
import express from "express";
import sellerController from "../controllers/sellerController";
import { requireAuth } from "../middlewares/authMiddleware";

const router = express.Router();

// public: get seller profile
router.get("/seller/:id", sellerController.getSellerProfile);

// public: increment seller profile view (called once per device by frontend)
router.post("/seller/:id/view", sellerController.incrementSellerView);

// protected: complete registration/profile (requires auth)
router.post("/seller/register", requireAuth, sellerController.register);

export default router;
