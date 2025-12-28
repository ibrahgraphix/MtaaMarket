// src/controllers/sellerController.ts
import { Request, Response, NextFunction } from "express";
import { AuthRequest } from "../middlewares/authMiddleware";
import authService from "../services/authService";
import * as productService from "../services/productService";

/**
 * Complete seller profile (existing)
 */
const register = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const sellerId = req.user?.sellerId as string;
    const { shopName, whatsappNumber, bio, region, city, street } = req.body;

    if (!sellerId || !shopName || !region || !city || !street) {
      return res
        .status(400)
        .json({ message: "Missing required registration fields" });
    }

    const updated = await authService.completeSellerProfile(sellerId, {
      shop_name: shopName,
      whatsapp_number: whatsappNumber,
      bio,
      region,
      city,
      street,
    });

    const { password_hash, ...rest } = updated;
    return res
      .status(200)
      .json({ message: "Seller profile completed", seller: rest });
  } catch (err: any) {
    console.error("Seller registration error:", err);
    if (err.status)
      return res.status(err.status).json({ message: err.message });
    next(err);
  }
};

/**
 * GET /api/seller/:id
 * Return seller profile (with product_count and profile_views)
 */
const getSellerProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const sellerId = req.params.id;
    if (!sellerId)
      return res.status(400).json({ message: "Seller id required" });
    const seller = await productService.getSellerById(sellerId);
    if (!seller) return res.status(404).json({ message: "Seller not found" });
    return res.json({ seller });
  } catch (err: any) {
    console.error("Get seller profile failed:", err);
    next(err);
  }
};

/**
 * POST /api/seller/:id/view
 * Increment seller profile views (public endpoint)
 */
const incrementSellerView = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const sellerId = req.params.id;
    if (!sellerId)
      return res.status(400).json({ message: "Seller id required" });
    const result = await productService.incrementSellerProfileView(sellerId);
    return res.json(result);
  } catch (err: any) {
    console.error("Increment seller view failed:", err);
    next(err);
  }
};

export default {
  register,
  getSellerProfile,
  incrementSellerView,
};
