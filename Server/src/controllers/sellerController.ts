// controllers/sellerController.ts
import { Response, NextFunction } from "express";
import { AuthRequest } from "../middlewares/authMiddleware";
import authService from "../services/authService";

const register = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // sellerId MUST come from the authenticated token (UUID string)
    const sellerId = req.user?.sellerId as string; // keep as string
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

export default { register };
