// src/services/authService.ts
import sellerRepo from "../repositories/sellerRepo";
import { hashPassword, comparePassword } from "../utils/hash";
import { signJwt } from "../utils/jwt";
import { SellerInsertRow, SellerRow } from "../models/sellers";
import slugify from "slugify";

const DEFAULT_MAX_PRODUCTS = 100;

async function registerSeller(input: {
  owner_name: string;
  email: string;
  phone: string;
  whatsapp_number?: string;
  password: string;
}): Promise<SellerRow> {
  // check existing email or phone
  const existingByEmail = await sellerRepo.findByEmail(input.email);
  if (existingByEmail) {
    const err: any = new Error("Email already registered");
    err.status = 409;
    throw err;
  }
  const existingByPhone = await sellerRepo.findByPhone(input.phone);
  if (existingByPhone) {
    const err: any = new Error("Phone already registered");
    err.status = 409;
    throw err;
  }

  const password_hash = await hashPassword(input.password);

  // NOTE: Do NOT generate shop_name here. We create an incomplete seller.
  const row: SellerInsertRow = {
    owner_name: input.owner_name,
    phone: input.phone,
    whatsapp_number: input.whatsapp_number ?? input.phone,
    email: input.email,
    password_hash,
    max_products: DEFAULT_MAX_PRODUCTS,
    is_verified: false,
    is_blocked: false,
    is_profile_complete: false,
  };

  const created = await sellerRepo.create(row);
  return created;
}

async function completeSellerProfile(
  sellerId: number,
  payload: {
    shop_name: string;
    whatsapp_number?: string | null;
    bio?: string | null;
    region?: string | null;
    city?: string | null;
    street?: string | null;
  }
): Promise<SellerRow> {
  // create slug from provided shop name
  const shop_slug = slugify(payload.shop_name, { lower: true, strict: true });
  const updated = await sellerRepo.completeProfile(sellerId, {
    shop_name: payload.shop_name,
    shop_slug,
    whatsapp_number: payload.whatsapp_number,
    bio: payload.bio,
    region: payload.region,
    city: payload.city,
    street: payload.street,
  });
  return updated;
}

/**
 * login by phone only (allow login even if profile incomplete)
 * -- NEW: block login if seller.is_blocked === true
 */
async function loginSellerByPhone(
  phone: string,
  password: string
): Promise<{ token: string; seller: SellerRow }> {
  const seller = await sellerRepo.findByPhone(phone);
  if (!seller) {
    const err: any = new Error("Seller not found");
    err.status = 404;
    err.errorCode = 100;
    throw err;
  }

  // NEW: prevent blocked sellers from logging in
  if ((seller as any).is_blocked === true) {
    const err: any = new Error("Account blocked. Contact support.");
    err.status = 403;
    err.errorCode = 102; // optional custom code
    throw err;
  }

  const passwordMatches = await comparePassword(password, seller.password_hash);
  if (!passwordMatches) {
    const err: any = new Error("Invalid password");
    err.status = 401;
    err.errorCode = 101;
    throw err;
  }

  // IMPORTANT: do NOT block login when profile incomplete. Return token and seller,
  // frontend will redirect to registration if needed.
  const token = signJwt({ sellerId: seller.id, email: seller.email });
  return { token, seller };
}

export default {
  registerSeller,
  completeSellerProfile,
  loginSellerByPhone,
};
