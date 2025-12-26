// controllers/authController.ts
import { Request, Response, NextFunction } from "express";
import authService from "../services/authService";

const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fullName, email, phoneNumber, password } = req.body;

    if (!fullName || !email || !phoneNumber || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const seller = await authService.registerSeller({
      owner_name: fullName,
      email,
      phone: phoneNumber,
      whatsapp_number: phoneNumber,
      password,
    });

    // do not return password hash
    const { password_hash, ...rest } = seller;
    return res.status(201).json({ message: "Seller created", seller: rest });
  } catch (err: any) {
    console.error("Signup Error:", err); // Log for debugging
    if (err.status) {
      const payload: any = { message: err.message };
      if (err.sellerId) payload.sellerId = err.sellerId;
      return res.status(err.status).json(payload);
    }
    next(err);
  }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // NOTE: login by phone only (phoneNumber + password)
    const { phoneNumber, password } = req.body;
    if (!phoneNumber || !password) {
      return res
        .status(400)
        .json({ message: "phoneNumber and password required" });
    }

    const { token, seller } = await authService.loginSellerByPhone(
      phoneNumber,
      password
    );
    const { password_hash, ...sellerSafe } = seller;
    return res.json({ message: "Login successful", token, seller: sellerSafe });
  } catch (err: any) {
    console.error("Login Error:", err); // Log for debugging
    if (err.status) {
      const payload: any = { message: err.message };
      if (err.sellerId) payload.sellerId = err.sellerId;
      return res.status(err.status).json(payload);
    }
    next(err);
  }
};

export default { signup, login };
