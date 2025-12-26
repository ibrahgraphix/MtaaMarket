// routes/index.ts
import { Router } from "express";
import authController from "../controllers/authController";
import sellerController from "../controllers/sellerController";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

// Auth routes
router.post("/auth/signup", authController.signup);
router.post("/auth/login", authController.login);

// Seller registration route (complete profile) — protected by JWT
router.post("/seller/register", requireAuth, sellerController.register);

export default router;
