// src/middlewares/adminMiddleware.ts
import { Request, Response, NextFunction } from "express";
import sellerRepo from "../repositories/sellerRepo";

export interface AuthRequest extends Request {
  user?: any;
}

/**
 * Helper: attempt to extract an ID (number or string) from a token payload.
 */
function extractSellerId(payload: any): number | string | null {
  if (!payload || typeof payload !== "object") return null;

  // common direct fields
  const candidates = [
    payload.sellerId,
    payload.seller_id,
    payload.id,
    payload.userId,
    payload.user_id,
    payload.sub,
    payload.payload,
    payload.user?.id,
    payload.seller?.id,
  ];

  for (const c of candidates) {
    if (c === undefined || c === null) continue;
    // if numeric string or number, return it
    if (typeof c === "number") return c;
    if (typeof c === "string") {
      if (c.trim() !== "") return c.trim();
    }
    if (typeof c === "object" && c?.id) {
      if (typeof c.id === "number" || typeof c.id === "string") return c.id;
    }
  }

  // last resort: scan payload values for numeric/string id
  for (const key of Object.keys(payload)) {
    const v = payload[key];
    if (typeof v === "number") return v;
    if (typeof v === "string" && v.trim() !== "") return v.trim();
  }

  return null;
}

function normalizePhoneForCompare(phone?: string | null) {
  if (!phone) return "";
  return phone.replace(/\s+/g, "").replace(/[^\d+]/g, "");
}

/**
 * requireSuperAdmin middleware:
 * - tries to resolve seller row by id
 * - if not found, tries by phone or email found in payload
 * - then checks is_super_admin flag OR phone fallback
 */
export async function requireSuperAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const payload = req.user;
    if (!payload) {
      return res.status(403).json({ message: "Forbidden: invalid token" });
    }

    const maybeId = extractSellerId(payload);
    let seller: any = null;

    if (maybeId !== null) {
      try {
        seller = await sellerRepo.findById(maybeId);
      } catch (err) {
        // if DB tried to parse id as uuid and failed, the repo is tolerant now.
        console.warn("findById error (non-fatal here):", err);
      }
    }

    // if not found by id, try phone from payload
    if (!seller) {
      const phoneFromPayload =
        payload?.phone ?? payload?.whatsapp_number ?? payload?.phone_number;
      if (phoneFromPayload) {
        seller = await sellerRepo.findByPhone(String(phoneFromPayload));
      }
    }

    // if still not found, try email from payload
    if (!seller && payload?.email) {
      seller = await sellerRepo.findByEmail(String(payload.email));
    }

    if (!seller) {
      return res.status(403).json({ message: "Forbidden: seller not found" });
    }

    // Preferred: check explicit DB flag
    if ((seller as any).is_super_admin === true) {
      return next();
    }

    // Fallback: tolerant phone comparison vs hard-coded admin phone
    const storedPhone = normalizePhoneForCompare(seller.phone);
    const SUPER_ADMIN_PHONE = "+255626178632";
    const normalizedSuper = normalizePhoneForCompare(SUPER_ADMIN_PHONE);

    const last9 = normalizedSuper.replace(/\D/g, "").slice(-9);
    const storedDigits = storedPhone.replace(/\D/g, "");

    if (storedPhone === normalizedSuper || storedDigits.endsWith(last9)) {
      return next();
    }

    return res.status(403).json({ message: "Forbidden: not super admin" });
  } catch (err) {
    console.error("SuperAdmin middleware error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
